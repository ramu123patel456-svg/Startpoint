const socket = new WebSocket("ws://localhost:3000");

const board = document.querySelector(".board");
const cells = document.querySelectorAll(".cell");
const statusText = document.getElementById("status");

let myTurn = false;
let mySymbol = "";
let gameStarted = false;

const winningCombinations = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

function checkWinner(boardState) {
    for (let combo of winningCombinations) {
        const [a, b, c] = combo;

        if (
            boardState[a] &&
            boardState[a] === boardState[b] &&
            boardState[a] === boardState[c]
        ) {
            return boardState[a];
        }
    }

    return null;
}

function checkDraw(boardState) {
    return boardState.every(cell => cell !== null);
}

function updateBoard(boardState) {
    boardState.forEach((value, index) => {
        cells[index].textContent = value || "";
    });

    const winner = checkWinner(boardState);

    if (winner) {
        statusText.textContent =
            winner === mySymbol
                ? "You Win!"
                : "You Lose!";
        gameStarted = false;
        return;
    }

    if (checkDraw(boardState)) {
        statusText.textContent = "Draw Game";
        gameStarted = false;
        return;
    }

    statusText.textContent = myTurn
        ? "Your Turn"
        : "Opponent Turn";
}

socket.onopen = () => {
    console.log("Connected to server");
};

socket.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === "start") {
        gameStarted = true;

        myTurn = data.currentPlayer;

        mySymbol = myTurn ? "X" : "O";

        statusText.textContent = myTurn
            ? "Your Turn"
            : "Opponent Turn";
    }

    if (data.type === "update") {
        myTurn = data.currentPlayer;

        updateBoard(data.board);
    }

    if (data.type === "opponent_left") {
        statusText.textContent = "Opponent Left The Game";
        gameStarted = false;
    }
};

socket.onclose = () => {
    statusText.textContent = "Disconnected From Server";
};

socket.onerror = (error) => {
    console.log("WebSocket Error:", error);
};

cells.forEach(cell => {
    cell.addEventListener("click", () => {
        if (!gameStarted) return;

        const index = cell.dataset.index;

        if (!myTurn) return;

        if (cell.textContent !== "") return;

        socket.send(
            JSON.stringify({
                type: "move",
                index: Number(index)
            })
        );
    });
});