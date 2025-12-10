const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("start-screen");
const gameUI = document.getElementById("game-ui");
const overlay = document.getElementById("overlay");
const retryBtn = document.getElementById("retry-btn");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");
const scoreValue = document.getElementById("score-value");
const highscoreValue = document.getElementById("highscore-value");
const finalScore = document.getElementById("final-score");

const sprites = {
  player: new Image(),
  enemy: new Image(),
  money: new Image(),
};
sprites.player.src = "assets/politician.png";
sprites.enemy.src = "assets/police.png";
sprites.money.src = "assets/money.png";

const highScoreKey = "corruptionRunHighScore";
let score = 0;
let highScore = Number(localStorage.getItem(highScoreKey)) || 0;
let isRunning = false;
let isGameOver = false;
let animationId = null;

const player = { x: 0, y: 0, w: 90, h: 90, speed: 4.2, r: 20 };
const enemy = { x: 0, y: 0, w: 100, h: 100, speed: 2.6, r: 28 };
const money = { x: 0, y: 0, w: 42, h: 42, r: 12 };

const keys = { up: false, down: false, left: false, right: false };

function updateScoreUI() {
  scoreValue.textContent = score;
  highscoreValue.textContent = highScore;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function randomPosition(size, max) {
  const margin = 10;
  return Math.random() * (max - size - margin * 2) + margin;
}

function getDot(obj) {
  return { x: obj.x + obj.w, y: obj.y + obj.h, r: obj.r };
}

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function dotsCollide(a, b) {
  return distance(a, b) < a.r + b.r + 5;
}

function dotsCollideGameOver(a, b) {
  return distance(a, b) < a.r + b.r - 25;
}

function placePlayer() {
  player.x = canvas.width / 2 - player.w / 2;
  player.y = canvas.height / 2 - player.h / 2;
}

function placeEnemy() {
  const edges = ["top", "bottom", "left", "right"];
  const edge = edges[Math.floor(Math.random() * edges.length)];
  if (edge === "top") {
    enemy.x = randomPosition(enemy.w, canvas.width);
    enemy.y = 0;
  } else if (edge === "bottom") {
    enemy.x = randomPosition(enemy.w, canvas.width);
    enemy.y = canvas.height - enemy.h;
  } else if (edge === "left") {
    enemy.x = 0;
    enemy.y = randomPosition(enemy.h, canvas.height);
  } else {
    enemy.x = canvas.width - enemy.w;
    enemy.y = randomPosition(enemy.h, canvas.height);
  }
}

function placeMoney() {
  let tries = 0;
  do {
    money.x = randomPosition(money.w, canvas.width);
    money.y = randomPosition(money.h, canvas.height);
    tries += 1;
  } while (
    tries < 10 &&
    (dotsCollide(getDot(money), getDot(player)) ||
      dotsCollide(getDot(money), getDot(enemy)))
  );
}

function resetPositions() {
  placePlayer();
  placeEnemy();
  placeMoney();
}

function startGame() {
  score = 0;
  isGameOver = false;
  isRunning = true;
  startScreen.classList.add("hidden");
  gameUI.classList.remove("hidden");
  overlay.classList.add("hidden");
  resetPositions();
  updateScoreUI();
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(gameLoop);
}

function resetGame() {
  score = 0;
  isGameOver = false;
  isRunning = true;
  overlay.classList.add("hidden");
  resetPositions();
  updateScoreUI();
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(gameLoop);
}

function endGame() {
  isGameOver = true;
  isRunning = false;
  finalScore.textContent = `Final score: ${score}`;
  overlay.classList.remove("hidden");
}

function handleInput() {
  if (!isRunning) return;
  if (keys.up) player.y -= player.speed;
  if (keys.down) player.y += player.speed;
  if (keys.left) player.x -= player.speed;
  if (keys.right) player.x += player.speed;
  player.x = clamp(player.x, 0, canvas.width - player.w);
  player.y = clamp(player.y, 0, canvas.height - player.h);
}

function moveEnemy() {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy) || 1;
  const stepX = (dx / distance) * enemy.speed;
  const stepY = (dy / distance) * enemy.speed;
  enemy.x = clamp(enemy.x + stepX, 0, canvas.width - enemy.w);
  enemy.y = clamp(enemy.y + stepY, 0, canvas.height - enemy.h);
}

function checkCollisions() {
  if (dotsCollide(getDot(player), getDot(money))) {
    score += 1;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem(highScoreKey, highScore);
    }
    updateScoreUI();
    placeMoney();
  }
  if (dotsCollideGameOver(getDot(player), getDot(enemy))) {
    endGame();
  }
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#fdf7ea");
  grad.addColorStop(1, "#f0f8ff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(163, 216, 255, 0.2)";
  for (let y = 20; y < canvas.height; y += 60) {
    ctx.fillRect(0, y, canvas.width, 24);
  }
}

function drawSprite(obj, sprite, fallbackColor) {
  if (sprite.complete && sprite.naturalWidth) {
    ctx.drawImage(sprite, obj.x, obj.y, obj.w, obj.h);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
  }
}

function draw() {
  drawBackground();
  drawSprite(money, sprites.money, "#ffd447");
  drawSprite(enemy, sprites.enemy, "#ff7a7a");
  drawSprite(player, sprites.player, "#4caf50");
  if (isGameOver) {
    ctx.fillStyle = "rgba(47, 79, 99, 0.35)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function gameLoop() {
  handleInput();
  if (isRunning) {
    moveEnemy();
    checkCollisions();
  }
  draw();
  animationId = requestAnimationFrame(gameLoop);
}

function setKeyState(key, isDown) {
  if (key === "ArrowUp" || key === "w") keys.up = isDown;
  if (key === "ArrowDown" || key === "s") keys.down = isDown;
  if (key === "ArrowLeft" || key === "a") keys.left = isDown;
  if (key === "ArrowRight" || key === "d") keys.right = isDown;
}

window.addEventListener("keydown", (e) => {
  if (
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)
  ) {
    e.preventDefault();
  }
  setKeyState(e.key.toLowerCase(), true);
});

window.addEventListener("keyup", (e) => {
  setKeyState(e.key.toLowerCase(), false);
});

startBtn.addEventListener("click", startGame);
retryBtn.addEventListener("click", startGame);
resetBtn.addEventListener("click", resetGame);

updateScoreUI();
