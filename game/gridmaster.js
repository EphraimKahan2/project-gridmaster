// ==========================================
// 1. משתני מערכת ומשחק
// ==========================================
let tor = 0;
let rows = 0;
let cols = 0;
let winCondition = 0;
let IsWin = false;
let lastPlayer = '';
let gameMode = "you"; // יכול להיות: "you", "bot", "server"
let time = 0;
let timer = null;
let timeX = time;
let timeO = time;
let currentPlayer = "O";
let movesX = 0;
let movesO = 0;
let socket = null;
let myRole = "";

// ==========================================
// 2. ריכוז אלמנטים (DOM Elements Cache)
// ==========================================
const DOM = {
    playBtn: document.getElementById('PlayBtn'),
    vsYouBtn: document.getElementById('youVSyouBtn'),
    vsBotBtn: document.getElementById('youVSbotBtn'),
    vsRandomBtn: document.getElementById('youVSrandomBtn'),
    playOptions: document.getElementById('PlayOptions'),
    boardOptions: document.getElementById('boardOptions'),
    center: document.getElementById('center'),
    resetBtn: document.getElementById('resetBtn'),
    backHomeBtn: document.getElementById('backHomeBtn'),
    nextPageBtn: document.getElementById('nextPage'),
    secX: document.getElementById('secondsX'),
    secO: document.getElementById('secondsO'),
    timerX: document.getElementById('timerX'),
    timerO: document.getElementById('timerO'),
    movesX: document.getElementById('movesX'),
    movesO: document.getElementById('movesO'),
    movesBoxX: document.getElementById('movesBoxX'),
    movesBoxO: document.getElementById('movesBoxO'),
    RulesText: document.getElementById('RulesText'),
    startScreen: document.getElementById('startScreen'),
    page1: document.getElementById('rulesPage1'),
    page2: document.getElementById('rulesPage2'),
    screenTitle: document.getElementById('screenTitle'),
    loadingScreen: document.getElementById('loadingScreen'),
};

// ==========================================
// 3. האזנה לאירועים (Event Listeners)
// ==========================================
DOM.playBtn.addEventListener('click', () => {
    DOM.playBtn.style.display = 'none';
    DOM.playOptions.style.display = 'block';
});

DOM.vsYouBtn.addEventListener('click', () => {
    gameMode = "you";
    DOM.playOptions.style.display = 'none';
    DOM.boardOptions.style.display = 'flex';
});

DOM.vsBotBtn.addEventListener('click', () => {
    gameMode = "bot";
    DOM.playOptions.style.display = 'none';
    DOM.boardOptions.style.display = 'flex';
});

DOM.vsRandomBtn.addEventListener('click', () => {
    ServerGame(); // הפעלת פונקציית הרשת החדשה
});

DOM.nextPageBtn?.addEventListener('click', () => {
    const isP1Visible = DOM.page1.style.display !== 'none';
    DOM.page1.style.display = isP1Visible ? 'none' : 'block';
    DOM.page2.style.display = isP1Visible ? 'block' : 'none';
});

// ==========================================
// 4. לוגיקת המשחק והלוח
// ==========================================
function chooseBoard(r, c, t) {
    rows = r;
    cols = c;
    time = t;
    winCondition = r - 1;
    if (DOM.boardOptions) DOM.boardOptions.style.display = "none";

    BuildBoard();
}

function BuildBoard() {
    let s = '';
    let n = 0;

    if (DOM.loadingScreen) DOM.loadingScreen.style.display = 'none';
    alert(DOM.RulesText.innerText + "\n\nלניצחון צריך רצף של: " + winCondition + "\nגודל הלוח הוא: " + rows + "X" + cols);

    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen', 'tie-screen');
    DOM.center.classList.add(`board-${rows}`);

    for (let i = 0; i < rows; i++) {
        s += `<div style="display: flex; justify-content: center;">`;
        for (let j = 0; j < cols; j++) {
            s += `<button id="${n}" class="boardCell" onclick="checkIfWon(this)">?</button>`;
            n++;
        }
        s += `</div>`;
    }

    if (DOM.screenTitle) DOM.screenTitle.style.display = 'none';
    DOM.center.innerHTML = s;
    resetState();
    startTimer();
}

function resetState() {
    clearInterval(timer);
    timeX = time; timeO = time; tor = 0; movesX = 0; movesO = 0;
    IsWin = false; lastPlayer = ""; currentPlayer = "O";

    DOM.movesX.innerText = 0;
    DOM.movesO.innerText = 0;
    DOM.secX.innerText = time;
    DOM.secO.innerText = time;

    if (DOM.resetBtn) DOM.resetBtn.style.display = "none";
    if (DOM.backHomeBtn) DOM.backHomeBtn.style.display = "none";

    [DOM.timerX, DOM.timerO, DOM.movesBoxX, DOM.movesBoxO].forEach(el => {
        if (el) el.style.display = 'block';
    });
    updateTimerUI();
}

function updateTimerUI() {
    let minX = Math.floor(timeX / 60);
    let secX = timeX % 60;
    DOM.secX.innerText = "❌: " + minX + " : " + (secX < 10 ? "0" : "") + secX;

    let minO = Math.floor(timeO / 60);
    let secO = timeO % 60;
    DOM.secO.innerText = "⭕: " + minO + " : " + (secO < 10 ? "0" : "") + secO;

    DOM.timerX.style.opacity = (currentPlayer === "X") ? "1" : "0.5";
    DOM.timerO.style.opacity = (currentPlayer === "O") ? "1" : "0.5";
}

function checkIfWon(t, isRemote = false) {
    if (IsWin || t.innerHTML !== "?") return;

    // הגנה למשחק רשת: מונע ממך ללחוץ בתור של היריב (אלא אם המהלך הגיע מהשרת דרך המחשב השני)
    if (gameMode === "server" && !isRemote && myRole !== currentPlayer) {
        console.log("Not your turn!");
        return;
    }

    t.innerHTML = currentPlayer;
    tor++;

    if (currentPlayer === "X") {
        t.style.backgroundColor = "#03b6fc";
        movesX++;
        DOM.movesX.innerText = movesX;
    } else {
        t.style.backgroundColor = "lightgreen";
        movesO++;
        DOM.movesO.innerText = movesO;
    }

    // אם אנחנו במשחק רשת והמהלך בוצע מקומית - נשלח אותו לשרת שיעדכן את המחשב השני
    if (gameMode === "server" && !isRemote) {
        socket.send(JSON.stringify({ type: "move", cellId: t.id }));
    }

    lastPlayer = currentPlayer;

    if (checkLogic(t.id)) {
        showWinMessage();
    } else if (tor === rows * cols) {
        showTieMessage();
    } else {
        currentPlayer = (currentPlayer === "X") ? "O" : "X";
        updateTimerUI();
        if (gameMode === "bot" && currentPlayer === "X") setTimeout(Bot, 500);
    }
}

function checkLogic(id) {
    const rowClicked = Math.floor(id / cols);
    const colClicked = id % cols;

    const count = (rStep, cStep) => {
        let r = rowClicked + rStep, c = colClicked + cStep, n = 0;
        while (r >= 0 && r < rows && c >= 0 && c < cols) {
            const btn = document.getElementById((r * cols + c).toString());
            if (btn?.innerHTML === currentPlayer) { n++; r += rStep; c += cStep; }
            else break;
        }
        return n;
    };

    return (1 + count(0, 1) + count(0, -1) >= winCondition ||
        1 + count(1, 0) + count(-1, 0) >= winCondition ||
        1 + count(1, 1) + count(-1, -1) >= winCondition ||
        1 + count(1, -1) + count(-1, 1) >= winCondition);
}

// ==========================================
// 5. מנגנון בוט ומערכת טיימרים
// ==========================================
function Bot() {
    if (IsWin || gameMode !== "bot" || currentPlayer !== "X") return;
    let freeCells = [];
    for (let i = 0; i < rows * cols; i++) {
        let btn = document.getElementById(i.toString());
        if (btn?.innerHTML === "?") freeCells.push(btn);
    }
    if (freeCells.length > 0) {
        let chosen = freeCells[Math.floor(Math.random() * freeCells.length)];
        checkIfWon(chosen);
    }
}

function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
        if (IsWin) return clearInterval(timer);
        if (currentPlayer === "X") {
            timeX--; if (timeX < 0) return playerLost("X");
        } else {
            timeO--; if (timeO < 0) return playerLost("O");
        }
        updateTimerUI();
    }, 1000);
}

function playerLost(player) {
    IsWin = true;
    lastPlayer = (player === "X") ? "O" : "X";
    showWinMessage();
}

// ==========================================
// 6. מסכי סיום, איפוס וחזרה הביתה
// ==========================================
function showWinMessage() {
    clearInterval(timer);
    IsWin = true;

    let imgSrc = `images/${lastPlayer}_WON.png`;
    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen', 'tie-screen');

    DOM.center.innerHTML = `
        <div class="winner-screen">
            <h2 class="winner-title">Winner: ${lastPlayer}!</h2>
            <img class="winner-image" src="${imgSrc}" alt="${lastPlayer} Won">
            
            <div id="endGameActions" style="display: flex;">
                <button id="resetBtn" onclick="resetGame()">
                    <img id="resetImg" src="images/play_again8.PNG" alt="Play Again">
                </button>
                <button id="backHomeBtn" onclick="BackHome()">
                    <img id="backHomeImg" src="images/backHome.png" alt="Back Home">
                </button>
            </div>
        </div>
    `;

    DOM.resetBtn = document.getElementById('resetBtn');
    DOM.backHomeBtn = document.getElementById('backHomeBtn');
}

function showTieMessage() {
    clearInterval(timer);
    IsWin = true;

    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen', 'tie-screen');
    DOM.center.innerHTML = `
        <div class="tie-screen">
            <h2 class="tie-title">IT'S A DRAW!</h2>
            <img src="images/gameTied.png" alt="Tie" class="tie-image">
            
            <div id="endGameActions" style="display: flex;">
                <button id="resetBtn" onclick="resetGame()">
                    <img id="resetImg" src="images/play_again8.PNG" alt="Play Again">
                </button>
                <button id="backHomeBtn" onclick="BackHome()">
                    <img id="backHomeImg" src="images/backHome.png" alt="Back Home">
                </button>
            </div>
        </div>
    `;

    DOM.resetBtn = document.getElementById('resetBtn');
    DOM.backHomeBtn = document.getElementById('backHomeBtn');
}

function resetGame() {
    localStorage.clear();
    BuildBoard();
}

function BackHome() {
    clearInterval(timer);

    // ניתוק בטוח ומסודר מהשרת במידה והיה משחק רשת פעיל
    if (socket) {
        socket.close();
        socket = null;
    }

    DOM.center.innerHTML = `
        <button id="PlayBtn">
            <img id="PlayImg" src="images/playXO.PNG" alt="play" title="Play GridMaster Game">
        </button>
    `;

    DOM.playBtn = document.getElementById('PlayBtn');
    DOM.playBtn.addEventListener('click', () => {
        DOM.playBtn.style.display = 'none';
        DOM.playOptions.style.display = 'block';
    });

    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen', 'tie-screen');
    if (DOM.screenTitle) DOM.screenTitle.style.display = 'block';

    [DOM.timerX, DOM.timerO, DOM.movesBoxX, DOM.movesBoxO].forEach(el => {
        if (el) el.style.display = 'none';
    });

    DOM.playOptions.style.display = 'none';
    DOM.boardOptions.style.display = 'none';
    if (DOM.loadingScreen) DOM.loadingScreen.style.display = 'none';

    IsWin = false;
    tor = 0; rows = 0; cols = 0;
}

// ==========================================
// 7. לוגיקת תקשורת ורשת (WebSockets)
// ==========================================
function ServerGame() {
    gameMode = "server";
    if (DOM.playOptions) DOM.playOptions.style.display = 'none';
    if (DOM.loadingScreen) DOM.loadingScreen.style.display = 'flex';

    // !!! החלף את הכתובת הזו ב-IP האמיתי של המחשב שמריץ את השרת !!!
    const serverIP = "10.79.65.193";
    socket = new WebSocket(`ws://${serverIP}:8080/`);

    socket.onopen = () => {
        console.log("Successfully connected to the game server!");
    };

    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);

        // הודעת הגדרת משחק ראשונית שמגיעה מהשרת
        if (data.type === "init") {
            myRole = data.role;
            console.log("Your assigned role is: " + myRole);

            // בניית הלוח לפי הפרמטרים שהשרת החליט עליהם
            chooseBoard(data.rows, data.cols, data.time);
        }
        // קבלת מהלך שבוצע במחשב השני בזמן אמת
        else if (data.type === "move") {
            const remoteCell = document.getElementById(data.cellId);
            if (remoteCell) {
                // העברת פרמטר true כדי לעקוף את מנגנון חסימת התור המקומי
                checkIfWon(remoteCell, true);
            }
        }
    };

    socket.onclose = () => {
        console.log("Connection to server lost.");
        alert("החיבור לשרת נתקע או נסגר בהצלחה.");
        BackHome();
    };

    socket.onerror = (error) => {
        console.error("WebSocket error:", error);
    };
}






/*
// ==========================================
// 1. הגדרות ומשתני מצב (State)
// ==========================================
let tor = 0
let rows = 0
let cols = 0
let winCondition = 0
let IsWin = false
let lastPlayer = ''
let gameMode = "you"
let time = 0 
let timer = null
let timeX = time
let timeO = time
let currentPlayer = "O"
let movesX = 0
let movesO = 0

console.log("window.innerHeight: " + window.innerHeight, "window.innerWidth : " + window.innerWidth);
// ==========================================
// 2. ריכוז אלמנטים (DOM Elements Cache)
// ==========================================
const DOM = {
    playBtn:      document.getElementById('PlayBtn'),
    vsYouBtn:     document.getElementById('youVSyouBtn'),
    vsBotBtn:     document.getElementById('youVSbotBtn'),
    vsRandomBtn:  document.getElementById('youVSrandomBtn'),
    playOptions:  document.getElementById('PlayOptions'),
    boardOptions: document.getElementById('boardOptions'),
    center:       document.getElementById('center'),
    resetBtn:     document.getElementById('resetBtn'),
    backHomeBtn:  document.getElementById('backHomeBtn'),
    nextPageBtn:  document.getElementById('nextPage'),
    secX:         document.getElementById('secondsX'),
    secO:         document.getElementById('secondsO'),
    timerX:       document.getElementById('timerX'),
    timerO:       document.getElementById('timerO'),
    movesX:       document.getElementById('movesX'),
    movesO:       document.getElementById('movesO'),
    movesBoxX:    document.getElementById('movesBoxX'),
    movesBoxO:    document.getElementById('movesBoxO'),
    RulesText:     document.getElementById('RulesText'),
    startScreen:  document.getElementById('startScreen'),
    page1:        document.getElementById('rulesPage1'),
    page2:        document.getElementById('rulesPage2'),
    screenTitle:  document.getElementById('screenTitle'),
};

// ==========================================
// 3. האזנה לאירועים (Event Listeners)
// ==========================================

DOM.playBtn.addEventListener('click', () => {
    DOM.playBtn.style.display = 'none';
    DOM.playOptions.style.display = 'block';
});

DOM.vsYouBtn.addEventListener('click', () => {
    gameMode = "you";
    DOM.playOptions.style.display = 'none';
    DOM.boardOptions.style.display = 'flex';
});

DOM.vsBotBtn.addEventListener('click', () => {
    gameMode = "bot";
    DOM.playOptions.style.display = 'none';
    DOM.boardOptions.style.display = 'flex';
});

DOM.vsRandomBtn.addEventListener('click', () => {
    ServerGame()
});

DOM.nextPageBtn?.addEventListener('click', () => {
    const isP1Visible = DOM.page1.style.display !== 'none';
    DOM.page1.style.display = isP1Visible ? 'none' : 'block';
    DOM.page2.style.display = isP1Visible ? 'block' : 'none';
});

// ==========================================
// 4. לוגיקת המשחק
// ==========================================

function chooseBoard(r, c, t) {
    rows = r;
    cols = c;
    time = t
    winCondition = r - 1;
    if (DOM.boardOptions) DOM.boardOptions.style.display = "none";
    BuildBoard();
}

function BuildBoard() {
    let s = '';
    let n = 0;
    
    alert(DOM.RulesText.innerText + "\n\nלניצחון צריך רצף של: " + winCondition + "\nגודל הלוח הוא: " + rows + "X" + cols);

    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen');
    DOM.center.classList.add(`board-${rows}`);

    for (let i = 0; i < rows; i++) {
        s += `<div style="display: flex; justify-content: center;">`;
        for (let j = 0; j < cols; j++) {
            s += `<button id="${n}" class="boardCell" onclick="checkIfWon(this)">?</button>`;
            n++;
        }
        s += `</div>`;
    }

    screenTitle.style.display = 'none';
    DOM.center.innerHTML = s;
    resetState();
    startTimer();
}

function resetState() {
    clearInterval(timer);
    timeX = time; timeO = time; tor = 0; movesX = 0; movesO = 0;
    IsWin = false; lastPlayer = ""; currentPlayer = "O";

    DOM.movesX.innerText = 0;
    DOM.movesO.innerText = 0;
    DOM.secX.innerText = time;
    DOM.secO.innerText = time;

    DOM.resetBtn.style.display = "none";
    DOM.backHomeBtn.style.display = "none";
    [DOM.timerX, DOM.timerO, DOM.movesBoxX, DOM.movesBoxO].forEach(el => {
        if(el) el.style.display = 'block';
    });
    updateTimerUI();
}

function updateTimerUI() {
    let minX = Math.floor(timeX / 60);
    let secX = timeX % 60;
    DOM.secX.innerText = "❌: " + minX + " : " + (secX < 10 ? "0" : "") + secX;

    let minO = Math.floor(timeO / 60);
    let secO = timeO % 60;
    DOM.secO.innerText = "⭕: " + minO + " : " + (secO < 10 ? "0" : "") + secO;

    DOM.timerX.style.opacity = (currentPlayer === "X") ? "1" : "0.5";
    DOM.timerO.style.opacity = (currentPlayer === "O") ? "1" : "0.5";
}


function checkIfWon(t) {
    if (IsWin || t.innerHTML !== "?") return;

    t.innerHTML = currentPlayer;
    tor++;

    if (currentPlayer === "X") {
        t.style.backgroundColor = "#03b6fc";
        movesX++;
        DOM.movesX.innerText = movesX;
    } else {
        t.style.backgroundColor = "lightgreen";
        movesO++;
        DOM.movesO.innerText = movesO;
    }

    lastPlayer = currentPlayer;
    
    // --- תוספת לשרת: שולחים את המהלך הנוכחי ---
    sendDataToServer({
        cellId: t.id,
        player: lastPlayer,
        tor: tor
    });
    // ----------------------------------------
    
    if (checkLogic(t.id)) {
        showWinMessage();
    } else if (tor === rows * cols) {
        showTieMessage();
    } else {
        currentPlayer = (currentPlayer === "X") ? "O" : "X";
        updateTimerUI();
        if (gameMode === "bot" && currentPlayer === "X") setTimeout(Bot, 500);
    }
}

function checkLogic(id) {
    const rowClicked = Math.floor(id / cols);
    const colClicked = id % cols;

    const count = (rStep, cStep) => {
        let r = rowClicked + rStep, c = colClicked + cStep, n = 0;
        while (r >= 0 && r < rows && c >= 0 && c < cols) {
            const btn = document.getElementById((r * cols + c).toString());
            if (btn?.innerHTML === currentPlayer) { n++; r += rStep; c += cStep; }
            else break;
        }
        return n;
    };

    return (1 + count(0, 1) + count(0, -1) >= winCondition || 
            1 + count(1, 0) + count(-1, 0) >= winCondition || 
            1 + count(1, 1) + count(-1, -1) >= winCondition || 
            1 + count(1, -1) + count(-1, 1) >= winCondition);
}

function Bot() {
    if (IsWin || gameMode !== "bot" || currentPlayer !== "X") return;
    let freeCells = [];
    for (let i = 0; i < rows * cols; i++) {
        let btn = document.getElementById(i.toString());
        if (btn?.innerHTML === "?") freeCells.push(btn);
    }
    if (freeCells.length > 0) {
        let chosen = freeCells[Math.floor(Math.random() * freeCells.length)];
        checkIfWon(chosen);
    }
}

function ServerGame()
{
   
}

function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
        if (IsWin) return clearInterval(timer);
        if (currentPlayer === "X") {
            timeX--; if (timeX < 0) return playerLost("X");
        } else {
            timeO--; if (timeO < 0) return playerLost("O");
        }
        updateTimerUI();
    }, 1000);
}

function playerLost(player) {
    IsWin = true;
    lastPlayer = (player === "X") ? "O" : "X";
    showWinMessage();
}

function showWinMessage() {
    clearInterval(timer);
    IsWin = true;

    let imgSrc = `images/${lastPlayer}_WON.png`;

    DOM.center.classList.remove('board-6', 'board-8', 'board-9');
    DOM.center.innerHTML = `
        <div class="winner-screen">
            <h2 class="winner-title">Winner: ${lastPlayer}!</h2>
            <img class="winner-image" src="${imgSrc}" alt="${lastPlayer} Won">
        </div>
    `;

    DOM.resetBtn.style.display = "inline-block";
    DOM.backHomeBtn.style.display = "inline-block";
}

function showTieMessage() {
    clearInterval(timer);
    IsWin = true;

    const centerDiv = document.getElementById("center");
    centerDiv.innerHTML = `
        <div class="tie-screen">
            <h2 class="tie-title">IT'S A DRAW!</h2>
            <img src="images/gameTied.png" alt="Tie" class="tie-image">
        </div>
    `;

    const resetBtn = document.getElementById("resetBtn");
    const backHomeBtn = document.getElementById("backHomeBtn");
    
    if (resetBtn) resetBtn.style.display = "inline-block";
    if (backHomeBtn) backHomeBtn.style.display = "inline-block";
}

function resetGame() {
    BuildBoard();
}

function BackHome() {
    clearInterval(timer);
    DOM.center.innerHTML = '';
    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen');

    if (DOM.screenTitle) DOM.screenTitle.style.display = 'block';

    DOM.playBtn.style.display = 'none';
    DOM.resetBtn.style.display = "none";
    DOM.backHomeBtn.style.display = "none";

    [DOM.timerX, DOM.timerO, DOM.movesBoxX, DOM.movesBoxO].forEach(el => {
        if (el) el.style.display = 'none';
    });

    DOM.playOptions.style.display = 'block';
    DOM.boardOptions.style.display = 'none';

    IsWin = false;
    tor = 0;
}

// ==========================================
// 5. תקשורת שרת (Server Communication)
// ==========================================

// ב-JS: שליחת המהלך האחרון לשרת
function sendDataToServer(moveData) {
    fetch('http://localhost:8080/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(moveData)
    }).catch(err => console.log("Network error (send):", err));
}

// ב-JS: משיכת הנתונים מהשרת כדי לראות אם השני שיחק (Polling)
async function pollServer() {
    if (IsWin) return; // לא למשוך נתונים אם המשחק הסתיים

    try {
        let response = await fetch('http://localhost:8080/api/data');
        let data = await response.json();

        // אם השרת מדווח על תור מתקדם יותר מהתור המקומי שלנו
        if (data && data.tor > tor) {
            const remoteBtn = document.getElementById(data.cellId);
            
            // מוודאים שהתא באמת פנוי ושהלחיצה מתבצעת
            if (remoteBtn && remoteBtn.innerHTML === "?") {
                checkIfWon(remoteBtn);
            }
        }
    } catch (err) {
        // מתעלמים משגיאות חיבור כדי שהקונסול לא יוצף כשהשרת למטה
    }
}

// מפעילים את הבדיקה מול השרת כל שנייה
setInterval(pollServer, 1000);
*/







// function interactRules(state) {
//     if (DOM.rulesBox) DOM.rulesBox.style.display = state;
// }
// // משתנים לשליטה באלמנטים
// var rulesBox = document.getElementById('rulesBox');
// var contentWrapper = document.querySelector('.content-wrapper');
// var page1 = document.getElementById('rulesPage1');
// var page2 = document.getElementById('rulesPage2');
// var nextBtn = document.getElementById('nextPage');

// // פונקציה אחידה לפתיחה וסגירה
// function interactRules(action) {
//     if (action === 'block') {
//         rulesBox.classList.add("show");
//         resetToEnglish(); // תמיד נפתח באנגלית כברירת מחדל
//     } else {
//         rulesBox.classList.remove("show");
//     }
// }
// // פונקציית עזר לאיפוס לאנגלית
// function resetToEnglish() {
//     page1.style.display = 'block';
//     page2.style.display = 'none';
//     nextBtn.innerText = "Next / Hebrew";
//     contentWrapper.style.direction = "ltr";
//     contentWrapper.style.textAlign = "left";
// }
// // דפדוף בין שפות
// nextBtn.onclick = function () {
//     if (page1.style.display !== 'none') {
//         // מעבר לעברית
//         page1.style.display = 'none';
//         page2.style.display = 'block';
//         nextBtn.innerText = "Back / English";

//         // משנה כיוון רק לתוכן, לא לכל הדיב של הכפתורים
//         contentWrapper.style.direction = "rtl";
//         contentWrapper.style.textAlign = "right";
//     } else {
//         // חזרה לאנגלית
//         resetToEnglish();
//     }
// };
// // תיקון לאירוע לחיצה על כפתור הסגירה
// document.getElementById('closeRulBtn').onclick = function() {
//     interactRules('none');
// };