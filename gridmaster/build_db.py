import sqlite3
import os

DB_NAME = 'gridmaster.db'

if os.path.exists(DB_NAME):
    os.remove(DB_NAME)
    print("קובץ מסד הנתונים הישן נמחק.")

connection = sqlite3.connect(DB_NAME)
cursor = connection.cursor()

# טבלת משתמשים
cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
""")
print("טבלת users נוצרה.")

# טבלת סטטיסטיקות (סיכומי ניצחונות/הפסדות)
cursor.execute("""
    CREATE TABLE IF NOT EXISTS user_stats (
        user_id INTEGER PRIMARY KEY,
        wins INTEGER DEFAULT 0,
        losses INTEGER DEFAULT 0,
        draws INTEGER DEFAULT 0,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
""")
print("טבלת user_stats נוצרה.")

# טבלת היסטוריית משחקים: מי שיחק כ-X, מי כ-O, ומי ניצח
cursor.execute("""
    CREATE TABLE IF NOT EXISTS game_matches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_x_id INTEGER NOT NULL,
        player_o_id INTEGER NOT NULL,
        winner TEXT NOT NULL,
        played_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (player_x_id) REFERENCES users(id),
        FOREIGN KEY (player_o_id) REFERENCES users(id)
    )
""")
print("טבלת game_matches נוצרה.")

# הכנסת משתמשים
users = [('admin','admin'),('user1','user1'),('user2','user2'),
         ('user3','user3'),('user4','user4'),('user5','user5'),('user6','user6')]
cursor.executemany("INSERT INTO users (username, password) VALUES (?, ?)", users)
print("משתמשים הוכנסו.")

# אתחול סטטיסטיקות לכל משתמש
for i in range(1, 8):
    cursor.execute("INSERT INTO user_stats (user_id, wins, losses, draws) VALUES (?, 0, 0, 0)", (i,))
print("סטטיסטיקות אותחלו.")

connection.commit()
connection.close()
print("---")
print("gridmaster.db מוכן!")