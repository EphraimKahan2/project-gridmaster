-- ==========================================
-- 1. הכנסת 6 המשתמשים לטבלת המשתמשים
-- ==========================================
INSERT INTO users (username, password) VALUES ('admin', 'admin');
INSERT INTO users (username, password) VALUES ('user1', 'user1');
INSERT INTO users (username, password) VALUES ('user2', 'user2');
INSERT INTO users (username, password) VALUES ('user3', 'user3');
INSERT INTO users (username, password) VALUES ('user4', 'user4');
INSERT INTO users (username, password) VALUES ('user5', 'user5');
INSERT INTO users (username, password) VALUES ('user6', 'user6');

-- ==========================================
-- 2. אתחול נתוני המשחק שלהם (מקושר לפי ה-ID שלהם)
-- ==========================================
INSERT INTO user_stats (user_id, wins, losses, draws) VALUES (1, 0, 0, 0);
INSERT INTO user_stats (user_id, wins, losses, draws) VALUES (2, 0, 0, 0);
INSERT INTO user_stats (user_id, wins, losses, draws) VALUES (3, 0, 0, 0);
INSERT INTO user_stats (user_id, wins, losses, draws) VALUES (4, 0, 0, 0);
INSERT INTO user_stats (user_id, wins, losses, draws) VALUES (5, 0, 0, 0);
INSERT INTO user_stats (user_id, wins, losses, draws) VALUES (6, 0, 0, 0);
INSERT INTO user_stats (user_id, wins, losses, draws) VALUES (7, 0, 0, 0);