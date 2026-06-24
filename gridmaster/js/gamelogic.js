const checkLogic = (id) => {
    const rowClicked = Math.floor(id / STATE.cols);
    const colClicked = id % STATE.cols;

    const count = (rStep, cStep) => {
        const traverse = (r, c, n) => {
            if (r < 0 || r >= STATE.rows || c < 0 || c >= STATE.cols) return n;
            if (DOM.getCell((r * STATE.cols + c).toString())?.innerHTML === STATE.currentPlayer) {
                return traverse(r + rStep, c + cStep, n + 1);
            }
            return n;
        };
        return traverse(rowClicked + rStep, colClicked + cStep, 0);
    };
    
    return (1 + count(0, 1) + count(0, -1) >= STATE.winCondition ||
            1 + count(1, 0) + count(-1, 0) >= STATE.winCondition ||
            1 + count(1, 1) + count(-1, -1) >= STATE.winCondition ||
            1 + count(1, -1) + count(-1, 1) >= STATE.winCondition);
};