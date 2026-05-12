const express = require("express");
const path = require("path");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

const games = [];

wss.on("connection", (ws) => {
    let game = games.find(g => g.players.length < 2);

    if (!game) {
        game = {
            players: [],
            board: Array(9).fill(null),
            currentPlayer: null,
            gameOver: false
        };

        games.push(game);
    }

    game.players.push(ws);

    if (game.players.length === 2) {
        game.currentPlayer = game.players[0];

        game.players.forEach(player =>
            player.send(
                JSON.stringify({
                    type: "start",
                    currentPlayer: game.currentPlayer === player
                })
            )
        );
    }

    ws.on("message", (message) => {
        const data = JSON.parse(message);
        const game = games.find(g => g.players.includes(ws));

        if (data.type === "move" && game && !game.gameOver) {
            if (
                game.currentPlayer === ws &&
                game.board[data.index] === null
            ) {
                game.board[data.index] =
                    game.currentPlayer === game.players[0] ? "X" : "O";

                game.currentPlayer =
                    game.currentPlayer === game.players[0]
                        ? game.players[1]
                        : game.players[0];

                game.players.forEach(player =>
                    player.send(
                        JSON.stringify({
                            type: "update",
                            board: game.board,
                            currentPlayer:
                                game.currentPlayer === player
                        })
                    )
                );
            }
        }
    });

    ws.on("close", () => {
        const game = games.find(g => g.players.includes(ws));

        if (game) {
            game.players.forEach(player => {
                if (player !== ws) {
                    player.send(
                        JSON.stringify({
                            type: "opponent_left"
                        })
                    );
                }
            });

            games.splice(games.indexOf(game), 1);
        }
    });
});

server.listen(3000, () => {
    console.log("Server running on port 3000");
});