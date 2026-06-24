const updateTimerUI = () => {
    DOM.secX.innerText = formatTime(STATE.timeX, "❌");
    DOM.secO.innerText = formatTime(STATE.timeO, "⭕");

    if (STATE.currentPlayer === "X") {
        toggleClass(DOM.timerX, 'active-x', 'inactive');
        toggleClass(DOM.timerO, 'inactive', 'active-o');
    } else {
        toggleClass(DOM.timerO, 'active-o', 'inactive');
        toggleClass(DOM.timerX, 'inactive', 'active-x');
    }
};

const startTimer = () => {
    clearInterval(STATE.timer);
    STATE.timer = setInterval(() => {
        if (STATE.IsWin) return clearInterval(STATE.timer);
        
        if (STATE.currentPlayer === "X") {
            if (--STATE.timeX < 0) return playerLost("X");
        } else {
            if (--STATE.timeO < 0) return playerLost("O");
        }
        updateTimerUI();
    }, 1000);
};