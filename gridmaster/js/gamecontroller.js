const openGameModes = () => {
    setDisplay(DOM.playBtn, 'none');
    setDisplay(DOM.playOptions, 'block');
    setDisplay(DOM.backBtn, 'flex');
};

const handleBackNavigation = () => {
    if (DOM.boardOptions?.style.display === 'flex') {
        setDisplay(DOM.boardOptions, 'none');
        setDisplay(DOM.playOptions, 'block');
    } else if (DOM.playOptions?.style.display === 'block') {
        setDisplay(DOM.playOptions, 'none');
        setDisplay(DOM.playBtn, 'block');
        setDisplay(DOM.backBtn, 'none');
    }
    closeAdminPanels();
};

const chooseBoard = (r, c, t, choosWinCode, isRemote = false, winCond = null) => {
    // 1. הגדרת ערכים ראשוניים
    let rows = parseInt(r, 10);
    let cols = parseInt(c, 10);
    let time = parseInt(t, 10);
    let winCondition = winCond ? parseInt(winCond, 10) : 4;

    if (choosWinCode) {
        rows = parseInt(prompt("Enter rows (6-9):"), 10);
        if (isNaN(rows)) rows = 6; 
        if (rows < 3) rows = 3;
        if (rows > 9) rows = 9;

        cols = parseInt(prompt("Enter cols (6-23):"), 10);
        if (isNaN(cols)) cols = 6; 
        if (cols < 3) cols = 3;
        if (cols >= 21) cols = 20;

        let maxWinCondition = rows > cols ? cols : rows;
        
        winCondition = parseInt(prompt(`Enter win condition (Max ${maxWinCondition}):`), 10);
        if (isNaN(winCondition)) winCondition = 4; 
        if (winCondition > maxWinCondition) winCondition = maxWinCondition;
        if (winCondition < 3) winCondition = 3;

        time = parseInt(prompt("Enter game time (seconds):"), 10);
        if (isNaN(time) || time <= 0) time = 60; 
    }
    STATE.rows = rows;
    STATE.cols = cols;
    STATE.time = time;
    STATE.winCondition = winCondition;

    // 5. ניקוי ממשק
    setDisplay(DOM.playOptions, "none");
    setDisplay(DOM.boardOptions, "none");
    setDisplay(DOM.backBtn, "none");

    // 6. שליחה לשרת או בנייה מקומית
    if (STATE.gameMode === "server" && !isRemote && STATE.socket) {
        STATE.socket.send(JSON.stringify({
            type: "join_queue",
            rows: STATE.rows,
            cols: STATE.cols,
            time: STATE.time,
            winCondition: STATE.winCondition
        }));
        setDisplay(DOM.loadingScreen, 'flex');
        return;
    }

    BuildBoard();
};

const BuildBoard = () => {
    setDisplay(DOM.loadingScreen, 'none');
    alert(`${DOM.RulesText.innerText}\n\nלניצחון צריך רצף של: ${STATE.winCondition}\nגודל הלוח הוא: ${STATE.rows}X${STATE.cols}`);

    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen', 'tie-screen');
    DOM.center.classList.add(`board-${STATE.rows}`);

    DOM.center.innerHTML = Array.from({ length: STATE.rows }).map((_, i) =>
        `<div style="display: flex; justify-content: center;">` +
        Array.from({ length: STATE.cols }).map((_, j) =>
            `<button id="${i * STATE.cols + j}" class="boardCell" onclick="checkIfWon(this)">?</button>`
        ).join('') +
        `</div>`
    ).join('');

    setDisplay(DOM.screenTitle, 'none');
    resetState();
    startTimer();
};

const resetState = () => {
    clearInterval(STATE.timer);
    STATE.timeX = STATE.time;
    STATE.timeO = STATE.time;
    STATE.tor = 0;
    STATE.movesX = 0;
    STATE.movesO = 0;
    STATE.IsWin = false;
    STATE.lastPlayer = "";
    STATE.currentPlayer = "O";

    DOM.movesX.innerText = 0;
    DOM.movesO.innerText = 0;
    DOM.secX.innerText = STATE.time;
    DOM.secO.innerText = STATE.time;

    setDisplay(DOM.resetBtnDynamic, "none");
    setDisplay(DOM.backHomeBtnDynamic, "none");

    [DOM.timerX, DOM.timerO, DOM.movesBoxX, DOM.movesBoxO].forEach(el => setDisplay(el, 'block'));
    updateTimerUI();
};

const checkIfWon = (t, isRemote = false) => {
    if (STATE.IsWin || t.innerHTML !== "?") return;
    if (STATE.gameMode === "server" && !isRemote && STATE.myRole !== STATE.currentPlayer) return;

    t.innerHTML = STATE.currentPlayer;
    STATE.tor++;

    if (STATE.currentPlayer === "X") {
        t.style.backgroundColor = "#03b6fc";
        DOM.movesX.innerText = ++STATE.movesX;
    } else {
        t.style.backgroundColor = "lightgreen";
        DOM.movesO.innerText = ++STATE.movesO;
    }

    if (STATE.gameMode === "server" && !isRemote && STATE.socket) {
        STATE.socket.send(JSON.stringify({ type: "move", cellId: t.id }));
    }

    STATE.lastPlayer = STATE.currentPlayer;

    if (checkLogic(t.id)) {
        renderEndScreen('win', isRemote);
    } else if (STATE.tor === STATE.rows * STATE.cols) {
        renderEndScreen('tie', isRemote);
    } else {
        STATE.currentPlayer = STATE.currentPlayer === "X" ? "O" : "X";
        updateTimerUI();
        if (STATE.gameMode === "bot" && STATE.currentPlayer === "X") setTimeout(Bot, 500);
    }
};

const playerLost = (player) => {
    STATE.lastPlayer = player === "X" ? "O" : "X";
    renderEndScreen('win', false);
};

const renderEndScreen = (resultType, isRemote = false) => {
    clearInterval(STATE.timer);
    STATE.IsWin = true;

    if (STATE.gameMode === "server" && STATE.socket && !isRemote) {
        STATE.socket.send(JSON.stringify({ 
            type: "game_over", 
            winner: resultType === 'tie' ? "draw" : STATE.lastPlayer 
        }));
    }

    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen', 'tie-screen');
    
    const contentHtml = resultType === 'tie' 
        ? `<div class="tie-screen">
            <h2 class="tie-title" id="gameStatusLabel">IT'S A DRAW!</h2>
            <img src="images/gameTied.png" alt="Tie" class="tie-image">`
        : `<div class="winner-screen">
            <h2 class="winner-title" id="gameStatusLabel">Winner: ${STATE.lastPlayer}!</h2>
            <img class="winner-image" src="images/${STATE.lastPlayer}_WON.png" alt="${STATE.lastPlayer} Won">`;

    DOM.center.innerHTML = `
        ${contentHtml}
            <div id="endGameActions" style="display: flex;">
                <button id="resetBtn" onclick="resetGame()"><img id="resetImg" src="images/play_again8.PNG" alt="Play Again"></button>
                <button id="backHomeBtn" onclick="BackHome()"><img id="backHomeImg" src="images/backHome.png" alt="Back Home"></button>
            </div>
        </div>`;
};

const resetGame = () => {
    localStorage.clear();
    if (STATE.gameMode === "server" && STATE.socket) {
        if (STATE.opponentWantsRematch) {
            STATE.socket.send(JSON.stringify({ type: "restart_game", rows: STATE.rows, cols: STATE.cols, time: STATE.time, winCondition: STATE.winCondition }));
            STATE.opponentWantsRematch = false;
            chooseBoard(STATE.rows, STATE.cols, STATE.time, false, true, STATE.winCondition);
        } else {
            STATE.socket.send(JSON.stringify({ type: "rematch_request" }));
            if (DOM.gameStatusLabel) DOM.gameStatusLabel.innerText = "Waiting for opponent...";
            if (DOM.resetBtnDynamic) { DOM.resetBtnDynamic.disabled = true; DOM.resetBtnDynamic.style.opacity = "0.5"; }
        }
        return;
    }
    BuildBoard();
};

const BackHome = () => {
    clearInterval(STATE.timer);
    if (STATE.socket) { STATE.socket.close(); STATE.socket = null; }

    DOM.center.innerHTML = `
        <button id="PlayBtn">
            <img id="PlayImg" src="images/playXO.PNG" alt="play" title="Play GridMaster Game">
        </button>`;
    
    bindPlayBtnListener();
    DOM.center.classList.remove('board-6', 'board-8', 'board-9', 'winner-screen', 'tie-screen');
    setDisplay(DOM.screenTitle, 'block');

    [DOM.timerX, DOM.timerO, DOM.movesBoxX, DOM.movesBoxO, DOM.playOptions, DOM.boardOptions, DOM.backBtn, DOM.loadingScreen].forEach(el => setDisplay(el, 'none'));
    
    closeAdminPanels();

    STATE.IsWin = false;
    STATE.tor = STATE.rows = STATE.cols = 0;
};

const bindPlayBtnListener = () => {
    DOM.playBtn = document.getElementById('PlayBtn');
    DOM.playBtn?.addEventListener('click', openGameModes);
};