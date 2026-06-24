const ServerGame = () => {
    setDisplay(DOM.loginModal, 'flex');
    setDisplay(DOM.loginError, 'none');
};

const cancelLogin = () => {
    setDisplay(DOM.loginModal, 'none');
};

const submitLogin = () => {
    const userInp = DOM.loginUsername.value.trim();
    const passInp = DOM.loginPassword.value.trim();

    if (!userInp || !passInp) {
        DOM.loginError.innerText = "חובה להכניס שם משתמש וסיסמה!";
        setDisplay(DOM.loginError, 'block');
        return;
    }
    setDisplay(DOM.loginError, 'none');

    STATE.socket = new WebSocket(`ws://${window.location.hostname}:8765`);

    STATE.socket.onopen = () => {
        STATE.socket.send(JSON.stringify({ type: "login", username: userInp, password: passInp }));
    };

    STATE.socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        const wsHandlers = {
            login_failed: () => {
                DOM.loginError.innerText = "שם משתמש או סיסמה שגויים!";
                setDisplay(DOM.loginError, 'block');
                STATE.socket.close();
            },
            login_success: () => {
                STATE.myUsername = data.username;
                STATE.gameMode = "server";
                setDisplay(DOM.loginModal, 'none');
                setDisplay(DOM.playOptions, 'none');
                setDisplay(DOM.boardOptions, 'flex');
                if (data.role === "Admin") setDisplay(DOM.adminSection, "block");
            },
            admin_users_data: () => renderUsersTable(data.users),
            admin_matches_data: () => renderMatchesTable(data.matches),
            waiting_for_opponent: () => {
                setDisplay(DOM.boardOptions, 'none');
                setDisplay(DOM.loadingScreen, 'flex');
                if (DOM.subtitle) DOM.subtitle.innerText = "Searching for opponent with same board configuration...";
            },
            role: () => STATE.myRole = data.role,
            ready: () => {
                setDisplay(DOM.loadingScreen, 'none');
                chooseBoard(data.rows, data.cols, data.time, false, true, data.winCondition);
            },
            opponent_wants_rematch: () => {
                STATE.opponentWantsRematch = true;
                if (DOM.gameStatusLabel) DOM.gameStatusLabel.innerText = "Opponent wants a rematch!";
            },
            restart_game: () => chooseBoard(data.rows, data.cols, data.time, false, true, data.winCondition),
            move: () => checkIfWon(DOM.getCell(data.cellId), true),
            game_over: () => {
                STATE.IsWin = true;
                clearInterval(STATE.timer);
                if (data.winner === "draw") renderEndScreen('tie', true);
                else { STATE.lastPlayer = data.winner; renderEndScreen('win', true); }
            },
            disconnect: () => {
                alert("היריב התנתק מהמשחק!");
                BackHome();
            }
        };

        if (wsHandlers[data.type]) wsHandlers[data.type]();
    };
};