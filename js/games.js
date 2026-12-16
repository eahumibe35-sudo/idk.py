(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  let gameName = "";
  let state = null;
  let timer = null;
  let scores = { snake: 0, pong: 0, "2048": 0 };
  let persistScores = () => {};

  function updateBestScores() {
    document.querySelectorAll("[data-best]").forEach(element => {
      element.textContent = String(scores[element.dataset.best] || 0);
    });
  }

  function recordScore(score) {
    if (score <= Number(scores[gameName] || 0)) return;
    scores[gameName] = score;
    persistScores(scores);
    updateBestScores();
  }

  function stop() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    state = null;
    gameName = "";
  }

  function start(name, savedScores, saveScores) {
    if (!["snake", "pong", "2048"].includes(name)) return false;
    stop();
    gameName = name;
    scores = savedScores;
    persistScores = saveScores;
    $("arcadeLobby").classList.add("hidden");
    $("gameScreen").classList.remove("hidden");
    $("gameTitle").textContent = name === "2048" ? "2048" : name.toUpperCase();
    $("gameStatus").textContent = "";
    $("gamePause").textContent = "PAUSE";
    $("gameArea").replaceChildren();

    if (name === "snake") startSnake();
    else if (name === "pong") startPong();
    else start2048();
    return true;
  }

  function showLobby() {
    stop();
    $("gameScreen").classList.add("hidden");
    $("arcadeLobby").classList.remove("hidden");
  }

  function restart() {
    if (gameName) start(gameName, scores, persistScores);
  }

  function togglePause() {
    if (!state || state.over) return;
    state.paused = !state.paused;
    $("gamePause").textContent = state.paused ? "RESUME" : "PAUSE";
    $("gameStatus").textContent = state.paused ? "PAUSED" : "RESUMED";
  }

  function finish(message) {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    if (state) state.over = true;
    $("gameStatus").textContent = message;
  }

  function randomIndex(limit) {
    return Math.floor(Math.random() * limit);
  }

  function startSnake() {
    state = {
      body: [[7, 8], [6, 8], [5, 8]],
      direction: [1, 0],
      nextDirection: [1, 0],
      food: null,
      score: 0,
      paused: false,
      over: false
    };

    const board = document.createElement("div");
    board.className = "snake-board";
    board.setAttribute("aria-label", "Snake game board");
    $("gameArea").appendChild(board);
    for (let index = 0; index < 256; index++) {
      const cell = document.createElement("i");
      cell.className = "snake-cell";
      board.appendChild(cell);
    }
    spawnFood();
    renderSnake();
    timer = setInterval(stepSnake, 145);
  }

  function spawnFood() {
    const empty = [];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (!state.body.some(([bodyX, bodyY]) => bodyX === x && bodyY === y)) {
          empty.push([x, y]);
        }
      }
    }
    state.food = empty.length ? empty[randomIndex(empty.length)] : null;
  }

  function renderSnake() {
    const cells = $("gameArea").querySelectorAll(".snake-cell");
    cells.forEach(cell => cell.className = "snake-cell");
    state.body.forEach(([x, y]) => cells[y * 16 + x].classList.add("snake-body"));
    if (state.food) cells[state.food[1] * 16 + state.food[0]].classList.add("snake-food");
    $("gameStatus").textContent = `SCORE ${state.score} / BEST ${scores.snake || 0}${state.paused ? " / PAUSED" : ""}`;
  }

  function stepSnake() {
    if (!state || state.paused || state.over) return;
    state.direction = state.nextDirection;
    const [x, y] = state.body[0];
    const [dx, dy] = state.direction;
    const nextX = x + dx;
    const nextY = y + dy;
    const ateFood = state.food && nextX === state.food[0] && nextY === state.food[1];
    const occupied = ateFood ? state.body : state.body.slice(0, -1);

    if (
      nextX < 0 || nextX >= 16 || nextY < 0 || nextY >= 16 ||
      occupied.some(([bodyX, bodyY]) => bodyX === nextX && bodyY === nextY)
    ) {
      finish(`GAME OVER / SCORE ${state.score}`);
      return;
    }

    state.body.unshift([nextX, nextY]);
    if (ateFood) {
      state.score += 10;
      recordScore(state.score);
      spawnFood();
      if (!state.food) {
        finish("GRID COMPLETE");
        return;
      }
    } else {
      state.body.pop();
    }
    renderSnake();
  }

  function startPong() {
    state = {
      playerY: 118,
      computerY: 118,
      ballX: 270,
      ballY: 145,
      velocityX: 3.3,
      velocityY: 2.2,
      playerScore: 0,
      computerScore: 0,
      paused: false,
      over: false
    };
    const field = document.createElement("div");
    field.className = "pong-field";
    field.innerHTML = '<div class="pong-paddle pong-player"></div><div class="pong-paddle pong-computer"></div><div class="pong-ball"></div>';
    $("gameArea").appendChild(field);
    renderPong();
    timer = setInterval(stepPong, 20);
  }

  function renderPong() {
    const field = $("gameArea").firstElementChild;
    if (!field) return;
    const width = field.clientWidth;
    const height = field.clientHeight;
    const player = field.querySelector(".pong-player");
    const computer = field.querySelector(".pong-computer");
    const ball = field.querySelector(".pong-ball");
    player.style.left = "12px";
    player.style.top = `${state.playerY}px`;
    computer.style.left = `${width - 22}px`;
    computer.style.top = `${state.computerY}px`;
    ball.style.left = `${state.ballX}px`;
    ball.style.top = `${state.ballY}px`;
    $("gameStatus").textContent = `YOU ${state.playerScore} / ${state.computerScore} CPU${state.paused ? " / PAUSED" : ""}`;
  }

  function stepPong() {
    if (!state || state.paused || state.over) return;
    const field = $("gameArea").firstElementChild;
    const width = field.clientWidth;
    const height = field.clientHeight;
    state.ballX += state.velocityX;
    state.ballY += state.velocityY;
    state.computerY = Math.max(
      0,
      Math.min(height - 65, state.computerY + Math.max(-2.1, Math.min(2.1, state.ballY - state.computerY - 32)))
    );

    if (state.ballY <= 0 || state.ballY >= height - 12) state.velocityY *= -1;
    if (
      state.velocityX < 0 && state.ballX <= 23 && state.ballX >= 10 &&
      state.ballY + 12 >= state.playerY && state.ballY <= state.playerY + 65
    ) {
      state.velocityX = Math.abs(state.velocityX) * 1.04;
    }
    if (
      state.velocityX > 0 && state.ballX >= width - 34 && state.ballX <= width - 18 &&
      state.ballY + 12 >= state.computerY && state.ballY <= state.computerY + 65
    ) {
      state.velocityX = -Math.abs(state.velocityX) * 1.04;
    }

    if (state.ballX < 0 || state.ballX > width) {
      if (state.ballX < 0) state.computerScore++;
      else state.playerScore++;
      if (state.playerScore >= 5 || state.computerScore >= 5) {
        if (state.playerScore >= 5) recordScore(state.playerScore);
        finish(state.playerScore >= 5 ? "SIGNAL WON" : "CPU WON");
        return;
      }
      state.ballX = width / 2;
      state.ballY = height / 2;
      state.velocityX = state.playerScore > state.computerScore ? 3.3 : -3.3;
      state.velocityY = (Math.random() - 0.5) * 5;
    }
    renderPong();
  }

  function start2048() {
    state = {
      grid: Array(16).fill(0),
      score: 0,
      paused: false,
      over: false
    };
    const board = document.createElement("div");
    board.className = "grid-2048";
    board.setAttribute("aria-label", "2048 game board");
    $("gameArea").appendChild(board);
    for (let index = 0; index < 16; index++) {
      const tile = document.createElement("div");
      tile.className = "tile-2048";
      board.appendChild(tile);
    }
    addTile();
    addTile();
    render2048();
  }

  function addTile() {
    const empty = state.grid.map((value, index) => value === 0 ? index : -1).filter(index => index >= 0);
    if (empty.length) state.grid[empty[randomIndex(empty.length)]] = Math.random() < 0.9 ? 2 : 4;
  }

  function render2048() {
    $("gameArea").querySelectorAll(".tile-2048").forEach((tile, index) => {
      const value = state.grid[index];
      tile.textContent = value ? String(value) : "";
      tile.dataset.value = String(value);
    });
    $("gameStatus").textContent = `SCORE ${state.score} / BEST ${scores["2048"] || 0}${state.paused ? " / PAUSED" : ""}`;
  }

  function move2048(direction) {
    if (state.paused || state.over) return;
    const previous = state.grid.join(",");

    for (let line = 0; line < 4; line++) {
      const indexes = [];
      for (let offset = 0; offset < 4; offset++) {
        const x = direction === "left" ? offset : direction === "right" ? 3 - offset : line;
        const y = direction === "up" ? offset : direction === "down" ? 3 - offset : line;
        indexes.push(y * 4 + x);
      }
      const values = indexes.map(index => state.grid[index]).filter(Boolean);
      const merged = [];
      for (let index = 0; index < values.length; index++) {
        if (values[index] === values[index + 1]) {
          merged.push(values[index] * 2);
          state.score += values[index] * 2;
          index++;
        } else {
          merged.push(values[index]);
        }
      }
      indexes.forEach((gridIndex, index) => state.grid[gridIndex] = merged[index] || 0);
    }

    if (state.grid.join(",") !== previous) {
      addTile();
      recordScore(state.score);
    }
    render2048();
    if (state.grid.includes(2048)) {
      finish("2048 REACHED");
      return;
    }
    if (!state.grid.includes(0) && !has2048Move()) finish("NO MOVES LEFT");
  }

  function has2048Move() {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const value = state.grid[y * 4 + x];
        if (
          (x < 3 && value === state.grid[y * 4 + x + 1]) ||
          (y < 3 && value === state.grid[(y + 1) * 4 + x])
        ) return true;
      }
    }
    return false;
  }

  function direction(input) {
    if (!state || state.over) return;
    if (gameName === "snake") {
      const vector = {
        up: [0, -1],
        down: [0, 1],
        left: [-1, 0],
        right: [1, 0]
      }[input];
      if (vector && !(vector[0] === -state.direction[0] && vector[1] === -state.direction[1])) {
        state.nextDirection = vector;
      }
    } else if (gameName === "pong") {
      const height = $("gameArea").firstElementChild.clientHeight;
      if (input === "up") state.playerY = Math.max(0, state.playerY - 25);
      if (input === "down") state.playerY = Math.min(height - 65, state.playerY + 25);
      renderPong();
    } else {
      move2048(input);
    }
  }

  window.CrimsonGames = {
    start,
    stop,
    showLobby,
    restart,
    togglePause,
    direction,
    updateBestScores,
    get currentGame() {
      return gameName;
    }
  };
})();
