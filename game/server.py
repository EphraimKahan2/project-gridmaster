import asyncio
import websockets
import json

# רשימת לקוחות פעילים
connected_clients = []

async def handler(websocket):
    connected_clients.append(websocket)
    
    # חלוקת תפקידים
    if len(connected_clients) == 1:
        role = "O"
    elif len(connected_clients) == 2:
        role = "X"
    else:
        role = "Spectator"
        
    print(f"[CONNECTED] New player joined. Total: {len(connected_clients)}. Assigned: {role}")
    
    # שליחת הודעת הגדרת תפקיד ראשונית
    init_data = {"type": "init", "role": role, "rows": 6, "cols": 6, "time": 60}
    await websocket.send(json.dumps(init_data))

    try:
        async for message in websocket:
            # קבלת מהלך משחקן והעברתו לשחקן השני
            print(f"[MOVE] Relaying data: {message}")
            for client in connected_clients:
                if client != websocket and client.open:
                    await client.send(message)
                    
    except websockets.ConnectionClosed:
        pass
    finally:
        connected_clients.remove(websocket)
        print(f"[DISCONNECTED] Player disconnected. Remaining: {len(connected_clients)}")

async def main():
    # הכתובת 0.0.0.0 פותחת את השרת לקבלת חיבורים מכל המחשבים ברשת
    async with websockets.serve(handler, "0.0.0.0", 8080):
        print("======= Python GridMaster Server =======")
        print("Server started on port 8080...")
        print("Listening for connections from ANY computer on the LAN...")
        await asyncio.Future()  # מריץ את השרת לתמיד

if __name__ == "__main__":
    asyncio.run(main())
