const closeAdminPanels = () => {
    setDisplay(DOM.adminSection, 'none');
    setDisplay(DOM.usersPanel, 'none');
    setDisplay(DOM.matchesPanel, 'none');
    DOM.showUsersBtn?.classList.remove('active');
    DOM.showMatchesBtn?.classList.remove('active');
};

const toggleAdminPanel = (panel, btn, wsCommand) => {
    if (!panel) return;
    if (panel.style.display === 'block') {
        setDisplay(panel, 'none');
        btn?.classList.remove('active');
    } else {
        if (STATE.socket?.readyState === WebSocket.OPEN) {
            STATE.socket.send(JSON.stringify({ type: wsCommand }));
        }
        btn?.classList.add('active');
    }
};

const requestAdminUsers = () => toggleAdminPanel(DOM.usersPanel, DOM.showUsersBtn, 'get_admin_users');
const requestAdminMatches = () => toggleAdminPanel(DOM.matchesPanel, DOM.showMatchesBtn, 'get_admin_matches');

const renderUsersTable = (users) => {
    if (!DOM.usersTbody || !DOM.usersPanel) return;
    DOM.usersTbody.innerHTML = users.map(user => `<tr><td>${user.username}</td><td>${user.password}</td></tr>`).join('');
    setDisplay(DOM.usersPanel, 'block');
};

const renderMatchesTable = (matches) => {
    if (!DOM.matchesTbody || !DOM.matchesPanel) return;
    if (!matches || matches.length === 0) {
        DOM.matchesTbody.innerHTML = `<tr><td colspan="3" class="match-empty">אין משחקים עדיין</td></tr>`;
        setDisplay(DOM.matchesPanel, 'block');
        return;
    }
    DOM.matchesTbody.innerHTML = matches.map(match => {
        const winnerHtml = match.winner === 'X' ? `<span class="match-winner">🏆 ${match.player_x}</span>` :
                           match.winner === 'O' ? `<span class="match-winner">🏆 ${match.player_o}</span>` :
                           `<span class="match-draw">🤝 תיקו</span>`;
        return `<tr><td>${match.player_x}</td><td>${match.player_o}</td><td>${winnerHtml}</td></tr>`;
    }).join('');
    setDisplay(DOM.matchesPanel, 'block');
};