import asyncio
import json
import websockets
import http.server
import socketserver
import threading
import sqlite3

#בישיבה
HOST = "10.79.65.193"

# HOST = "192.168.1.233"
HTTP_PORT = 8080
WS_PORT = 8765
DB_NAME = 'gridmaster.db'

# ==========================================
# פונקציות מסד הנתונים
# ==========================================

def verify_user(username, password):
    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()
    cursor.execute("SELECT id FROM users WHERE username = ? AND password = ?", (username, password))
    result = cursor.fetchone()
    connection.close()
    return result[0] if result else None

def update_player_stat(user_id, column_name):
    if user_id is None:
        return
    if column_name not in ["wins", "losses", "draws"]:
        return
    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()
    cursor.execute(f"UPDATE user_stats SET {column_name} = {column_name} + 1 WHERE user_id = ?", (user_id,))
    connection.commit()
    connection.close()

def record_match(x_id, o_id, winner):
    """רושם תוצאת משחק להיסטוריה: מי שיחק X, מי O, ומי ניצח"""
    if x_id is None or o_id is None:
        return
    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()
    cursor.execute(
        "INSERT INTO game_matches (player_x_id, player_o_id, winner) VALUES (?, ?, ?)",
        (x_id, o_id, winner)
    )
    connection.commit()
    connection.close()

def get_all_users():
    """מחזיר רשימת כל המשתמשים עם הסיסמאות — לאדמין בלבד"""
    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()
    cursor.execute("SELECT username, password FROM users ORDER BY id")
    rows = cursor.fetchall()
    connection.close()
    return [{"username": r[0], "password": r[1]} for r in rows]

def get_all_matches():
    """מחזיר היסטוריית משחקים: שמות השחקנים (X, O) ומי ניצח"""
    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()
    cursor.execute("""
        SELECT
            ux.username AS player_x,
            uo.username AS player_o,
            gm.winner,
            gm.played_at
        FROM game_matches gm
        JOIN users ux ON gm.player_x_id = ux.id
        JOIN users uo ON gm.player_o_id = uo.id
        ORDER BY gm.played_at DESC
    """)
    rows = cursor.fetchall()
    connection.close()
    return [{"player_x": r[0], "player_o": r[1], "winner": r[2], "played_at": r[3]} for r in rows]

# ==========================================
# שרת HTTP
# ==========================================

class MyHttpRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()

def start_http_server():
    with socketserver.ThreadingTCPServer((HOST, HTTP_PORT), MyHttpRequestHandler) as httpd:
        print(f"HTTP Server running on http://{HOST}:{HTTP_PORT}")
        httpd.serve_forever()

http_thread = threading.Thread(target=start_http_server, daemon=True)
http_thread.start()

# ==========================================
# נתוני זמן-ריצה
# ==========================================

waiting_queue = []
active_games = {}
players_roles = {}
players_database_ids = {}
players_usernames = {}

# ==========================================
# WebSocket handler
# ==========================================

async def game_handler(websocket):
    global waiting_queue
    try:
        async for message in websocket:
            data = json.loads(message)
            message_type = data.get("type")

            # --- התחברות ---
            if message_type == "login":
                input_username = data.get("username")
                input_password = data.get("password")
                user_id = await asyncio.to_thread(verify_user, input_username, input_password)
                if user_id:
                    players_database_ids[websocket] = user_id
                    players_usernames[websocket] = input_username
                    user_role = "Admin" if input_username == "admin" else "User"
                    await websocket.send(json.dumps({
                        "type": "login_success",
                        "username": input_username,
                        "role": user_role
                    }))
                else:
                    await websocket.send(json.dumps({
                        "type": "login_failed",
                        "message": "Wrong username or password!"
                    }))

            # --- אדמין: קבל רשימת משתמשים וסיסמאות ---
            elif message_type == "get_admin_users":
                if players_usernames.get(websocket) == "admin":
                    users_data = await asyncio.to_thread(get_all_users)
                    await websocket.send(json.dumps({
                        "type": "admin_users_data",
                        "users": users_data
                    }))
                else:
                    await websocket.send(json.dumps({"type": "unauthorized_access"}))

            # --- אדמין: קבל היסטוריית משחקים ---
            elif message_type == "get_admin_matches":
                if players_usernames.get(websocket) == "admin":
                    matches_data = await asyncio.to_thread(get_all_matches)
                    await websocket.send(json.dumps({
                        "type": "admin_matches_data",
                        "matches": matches_data
                    }))
                else:
                    await websocket.send(json.dumps({"type": "unauthorized_access"}))

            # --- כניסה לתור ---
            elif message_type == "join_queue":
                rows = data.get("rows")
                cols = data.get("cols")
                time = data.get("time")
                win_condition = data.get("winCondition", 4)
                match_found = False
                for i, waiting_player in enumerate(waiting_queue):
                    cfg = waiting_player['config']
                    if (cfg['rows'] == rows and cfg['cols'] == cols and
                            cfg['time'] == time and cfg['winCondition'] == win_condition):
                        opponent_ws = waiting_player['ws']
                        waiting_queue.pop(i)
                        active_games[websocket] = opponent_ws
                        active_games[opponent_ws] = websocket
                        players_roles[websocket] = "X"
                        players_roles[opponent_ws] = "O"
                        await websocket.send(json.dumps({"type": "role", "role": "X"}))
                        await opponent_ws.send(json.dumps({"type": "role", "role": "O"}))
                        ready_message = {
                            "type": "ready",
                            "rows": rows, "cols": cols,
                            "time": time, "winCondition": win_condition
                        }
                        await websocket.send(json.dumps(ready_message))
                        await opponent_ws.send(json.dumps(ready_message))
                        match_found = True
                        break
                if not match_found:
                    if not any(p['ws'] == websocket for p in waiting_queue):
                        waiting_queue.append({
                            'ws': websocket,
                            'config': {"rows": rows, "cols": cols, "time": time, "winCondition": win_condition}
                        })
                    await websocket.send(json.dumps({"type": "waiting_for_opponent"}))

            # --- סיום משחק: עדכון סטטיסטיקות ורישום היסטוריה ---
            elif message_type == "game_over":
                winner = data.get("winner")
                opponent_ws = active_games.get(websocket)
                my_id = players_database_ids.get(websocket)
                opp_id = players_database_ids.get(opponent_ws) if opponent_ws else None
                my_role = players_roles.get(websocket)

                # קביעת מי שיחק X ומי O לרישום ההיסטוריה
                if my_role == "X":
                    x_id, o_id = my_id, opp_id
                else:
                    x_id, o_id = opp_id, my_id

                # רישום המשחק להיסטוריה
                await asyncio.to_thread(record_match, x_id, o_id, winner)

                # עדכון סטטיסטיקות אישיות
                if winner == "draw":
                    if my_id is not None:
                        await asyncio.to_thread(update_player_stat, my_id, "draws")
                    if opp_id is not None:
                        await asyncio.to_thread(update_player_stat, opp_id, "draws")
                else:
                    if winner == my_role:
                        if my_id is not None:
                            await asyncio.to_thread(update_player_stat, my_id, "wins")
                        if opp_id is not None:
                            await asyncio.to_thread(update_player_stat, opp_id, "losses")
                    else:
                        if my_id is not None:
                            await asyncio.to_thread(update_player_stat, my_id, "losses")
                        if opp_id is not None:
                            await asyncio.to_thread(update_player_stat, opp_id, "wins")

                if opponent_ws:
                    await opponent_ws.send(json.dumps({"type": "game_over", "winner": winner}))

            # --- שידור מהלך ליריב ---
            elif message_type == "move":
                opponent_ws = active_games.get(websocket)
                if opponent_ws:
                    await opponent_ws.send(json.dumps({
                        "type": "move",
                        "cellId": data.get("cellId")
                    }))

            # --- בקשת משחק חוזר ---
            elif message_type == "rematch_request":
                opponent_ws = active_games.get(websocket)
                if opponent_ws:
                    await opponent_ws.send(json.dumps({"type": "opponent_wants_rematch"}))

            # --- איתחול משחק חוזר ---
            elif message_type == "restart_game":
                opponent_ws = active_games.get(websocket)
                if opponent_ws:
                    rows = data.get("rows")
                    cols = data.get("cols")
                    time = data.get("time")
                    win_condition = data.get("winCondition")
                    players_roles[websocket], players_roles[opponent_ws] = (
                        players_roles[opponent_ws], players_roles[websocket]
                    )
                    await websocket.send(json.dumps({"type": "role", "role": players_roles[websocket]}))
                    await opponent_ws.send(json.dumps({"type": "role", "role": players_roles[opponent_ws]}))
                    restart_msg = {
                        "type": "restart_game",
                        "rows": rows, "cols": cols,
                        "time": time, "winCondition": win_condition
                    }
                    await websocket.send(json.dumps(restart_msg))
                    await opponent_ws.send(json.dumps(restart_msg))

    except websockets.exceptions.ConnectionClosed:
        pass
    finally:
        waiting_queue = [p for p in waiting_queue if p['ws'] != websocket]
        if websocket in active_games:
            opponent_ws = active_games[websocket]
            del active_games[websocket]
            if opponent_ws in active_games:
                del active_games[opponent_ws]
            try:
                await opponent_ws.send(json.dumps({"type": "disconnect"}))
            except websockets.exceptions.ConnectionClosed:
                pass
        for d in [players_roles, players_database_ids, players_usernames]:
            if websocket in d:
                del d[websocket]


async def main():
    async with websockets.serve(game_handler, HOST, WS_PORT):
        print(f"WebSocket Server running on ws://{HOST}:{WS_PORT}")
        await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[!] השרת נסגר בצורה מסודרת על ידי המשתמש (Ctrl+C).")