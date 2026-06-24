window.checkIfWon = checkIfWon;
window.resetGame = resetGame;
window.BackHome = BackHome;
window.cancelLogin = cancelLogin;
window.submitLogin = submitLogin;
window.requestAdminUsers = requestAdminUsers;
window.requestAdminMatches = requestAdminMatches;
window.chooseBoard = chooseBoard;

// Boot Event Listeners
bindPlayBtnListener();
DOM.backBtn?.addEventListener('click', handleBackNavigation);

DOM.vsYouBtn?.addEventListener('click', () => {
    STATE.gameMode = "you";
    setDisplay(DOM.playOptions, 'none');
    setDisplay(DOM.boardOptions, 'flex');
});

DOM.vsBotBtn?.addEventListener('click', () => {
    STATE.gameMode = "bot";
    setDisplay(DOM.playOptions, 'none');
    setDisplay(DOM.boardOptions, 'flex');
});

DOM.vsRandomBtn?.addEventListener('click', () => ServerGame());