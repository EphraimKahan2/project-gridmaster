const Bot = () => {
    if (STATE.IsWin || STATE.gameMode !== "bot" || STATE.currentPlayer !== "X") return;

    const analyzeLine = (row, col, rStep, cStep, player) => {
        const traverse = (r, c, n, openEnds) => {
            if (r < 0 || r >= STATE.rows || c < 0 || c >= STATE.cols) return { count: n, openEnds };
            const btn = DOM.getCell((r * STATE.cols + c).toString());
            if (btn?.innerHTML === player) return traverse(r + rStep, c + cStep, n + 1, openEnds);
            if (btn?.innerHTML === "?") return { count: n, openEnds: openEnds + 1 };
            return { count: n, openEnds };
        };
        const fwd = traverse(row + rStep, col + cStep, 0, 0);
        const bwd = traverse(row - rStep, col - cStep, 0, 0);
        return { count: 1 + fwd.count + bwd.count, openEnds: fwd.openEnds + bwd.openEnds };
    };

    const result = Array.from({ length: STATE.rows * STATE.cols }).reduce((acc, _, i) => {
        const btn = DOM.getCell(i.toString());
        if (btn?.innerHTML !== "?") return acc;

        const row = Math.floor(i / STATE.cols);
        const col = i % STATE.cols;

        const scores = [{ r: 0, c: 1 }, { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: -1 }].reduce((scoreAcc, dir) => {
            const botLine = analyzeLine(row, col, dir.r, dir.c, "X");
            const playerLine = analyzeLine(row, col, dir.r, dir.c, "O");
            
            const wScore = botLine.count >= STATE.winCondition ? 200000 : playerLine.count >= STATE.winCondition ? 80000 : 0;
            const bThreat = (botLine.count === STATE.winCondition - 1 && botLine.openEnds > 0) ? 3000 : 0;
            const pThreat = (playerLine.count === STATE.winCondition - 1 && playerLine.openEnds > 0) ? 1500 : 0;
            
            return {
                score: scoreAcc.score + wScore + bThreat + pThreat + (botLine.count * 25) + (playerLine.count * 12),
                botThreats: scoreAcc.botThreats + (bThreat > 0 ? 1 : 0),
                playerThreats: scoreAcc.playerThreats + (pThreat > 0 ? 1 : 0)
            };
        }, { score: 0, botThreats: 0, playerThreats: 0 });

        const distScore = (STATE.rows + STATE.cols - (Math.abs(row - STATE.rows / 2) + Math.abs(col - STATE.cols / 2))) * 0.5;
        const totalScore = scores.score + distScore + (scores.botThreats >= 2 ? 50000 : 0) + (scores.playerThreats >= 2 ? 20000 : 0);

        if (totalScore > acc.maxScore) return { maxScore: totalScore, bestCells: [btn] };
        if (totalScore === acc.maxScore) return { maxScore: acc.maxScore, bestCells: [...acc.bestCells, btn] };
        return acc;
    }, { bestCells: [], maxScore: -1 });

    if (result.bestCells.length > 0) {
        checkIfWon(result.bestCells[Math.floor(Math.random() * result.bestCells.length)]);
    }
};