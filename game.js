const size = 8;
const maxHp = 12;
const symbols = {
  empty: "",
  wall: "",
  player: "●",
  monster: "◆",
  potion: "+",
  chest: "◇",
  stairs: "▣",
};

const board = document.querySelector("#board");
const message = document.querySelector("#message");
const hpValue = document.querySelector("#hpValue");
const attackValue = document.querySelector("#attackValue");
const floorValue = document.querySelector("#floorValue");
const scoreValue = document.querySelector("#scoreValue");
const bestValue = document.querySelector("#bestValue");
const restartButton = document.querySelector("#restartButton");

let tiles = [];
let player = {};
let state = {};

function newRun() {
  state = {
    hp: maxHp,
    attack: 3,
    floor: 1,
    score: 0,
    alive: true,
    best: readBestScore(),
  };
  buildFloor("Fresh run. Find the stairs before the dungeon bites back.");
}

function buildFloor(nextMessage) {
  tiles = Array.from({ length: size * size }, () => ({ type: "empty" }));
  player = { x: 0, y: 0 };

  setTile(0, 0, "player");
  setTile(size - 1, size - 1, "stairs");
  scatter("wall", 7);
  scatter("monster", 7 + Math.min(5, state.floor));
  scatter("potion", 2);
  scatter("chest", 3);
  render(nextMessage);
}

function scatter(type, count) {
  let placed = 0;
  while (placed < count) {
    const x = randomInt(0, size - 1);
    const y = randomInt(0, size - 1);
    if ((x === 0 && y === 0) || (x === size - 1 && y === size - 1)) continue;
    if (type === "wall" && isMainPath(x, y)) continue;
    if (getTile(x, y).type !== "empty") continue;
    setTile(x, y, type);
    placed += 1;
  }
}

function move(dx, dy) {
  if (!state.alive) {
    newRun();
    return;
  }

  const nextX = player.x + dx;
  const nextY = player.y + dy;
  if (!isInside(nextX, nextY)) return;

  const target = getTile(nextX, nextY);
  const targetType = target.type;
  if (target.type === "wall") {
    render("Blocked. The wall wins this round.");
    flash(nextX, nextY);
    return;
  }

  if (target.type === "monster" && !fightMonster(nextX, nextY)) return;
  if (target.type === "potion") drinkPotion();
  if (target.type === "chest") openChest();
  if (target.type === "stairs") descend();

  if (state.alive && getTile(nextX, nextY).type !== "stairs") {
    setTile(player.x, player.y, "empty");
    player = { x: nextX, y: nextY };
    setTile(player.x, player.y, "player");
    render();
    if (["monster", "potion", "chest"].includes(targetType)) flash(nextX, nextY);
  }
}

function fightMonster(x, y) {
  const monsterHp = randomInt(3, 6) + state.floor;
  const damageTaken = Math.max(0, randomInt(1, 4) + state.floor - randomInt(1, 3));
  state.hp -= damageTaken;

  if (state.attack >= monsterHp || Math.random() > 0.28) {
    state.score += 10 + state.floor * 3;
    flash(x, y);
    render(`Hit! Monster down. Took ${damageTaken} damage.`);
  } else {
    render(`Clash! You took ${damageTaken} damage and need another bump.`);
    flash(x, y);
    if (state.hp <= 0) endRun();
    return false;
  }

  if (state.hp <= 0) {
    endRun();
    return false;
  }
  return true;
}

function drinkPotion() {
  const healed = randomInt(3, 5);
  state.hp = Math.min(maxHp, state.hp + healed);
  state.score += 4;
  render(`Potion +${healed} HP. Quick sip, back to it.`);
}

function openChest() {
  if (Math.random() > 0.45) {
    state.attack += 1;
    state.score += 12;
    render("Chest found: sharper blade. ATK +1.");
  } else {
    const points = randomInt(15, 28);
    state.score += points;
    render(`Chest found: ${points} glittering points.`);
  }
}

function descend() {
  state.floor += 1;
  state.score += 25;
  buildFloor(`Floor ${state.floor}. Harder, faster, worth more.`);
}

function endRun() {
  state.alive = false;
  state.hp = 0;
  state.best = Math.max(state.best, state.score);
  saveBestScore(state.best);
  render(`Run over. Score ${state.score}. Tap any move or restart.`);
}

function render(nextMessage) {
  board.innerHTML = "";
  tiles.forEach((tile, index) => {
    const cell = document.createElement("div");
    cell.className = `tile ${tile.type}`;
    cell.textContent = symbols[tile.type];
    cell.setAttribute("role", "gridcell");
    cell.dataset.index = index;
    board.appendChild(cell);
  });

  hpValue.textContent = state.hp;
  attackValue.textContent = state.attack;
  floorValue.textContent = state.floor;
  scoreValue.textContent = state.score;
  bestValue.textContent = state.best;
  if (nextMessage) message.textContent = nextMessage;
}

function flash(x, y) {
  const cell = board.children[indexOf(x, y)];
  if (!cell) return;
  cell.classList.add("hit");
  window.setTimeout(() => cell.classList.remove("hit"), 110);
}

function getTile(x, y) {
  return tiles[indexOf(x, y)];
}

function setTile(x, y, type) {
  tiles[indexOf(x, y)] = { type };
}

function indexOf(x, y) {
  return y * size + x;
}

function isInside(x, y) {
  return x >= 0 && x < size && y >= 0 && y < size;
}

function isMainPath(x, y) {
  return y === 0 || x === size - 1;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function readBestScore() {
  try {
    return Number(localStorage.getItem("pocket-depths-best") || 0);
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    localStorage.setItem("pocket-depths-best", String(score));
  } catch {
    // Some embedded previews block storage. The game should still run.
  }
}

document.addEventListener("keydown", (event) => {
  const keys = {
    ArrowUp: [0, -1],
    w: [0, -1],
    ArrowLeft: [-1, 0],
    a: [-1, 0],
    ArrowDown: [0, 1],
    s: [0, 1],
    ArrowRight: [1, 0],
    d: [1, 0],
  };
  const direction = keys[event.key];
  if (!direction) return;
  event.preventDefault();
  move(direction[0], direction[1]);
});

document.querySelectorAll("[data-move]").forEach((button) => {
  const directions = {
    up: [0, -1],
    left: [-1, 0],
    down: [0, 1],
    right: [1, 0],
  };
  button.addEventListener("click", () => {
    const direction = directions[button.dataset.move];
    move(direction[0], direction[1]);
  });
});

restartButton.addEventListener("click", newRun);

newRun();
