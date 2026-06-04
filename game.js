const size = 8;
const maxHp = 14;
const tileLabels = {
  empty: "Dungeon floor",
  wall: "Stone wall",
  player: "Adventurer",
  monster: "Monster",
  potion: "Health potion",
  chest: "Treasure chest",
  keyChest: "Key chest",
  stairs: "Locked stairs",
};

const icons = {
  empty: "",
  wall: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M7 13h50v38H7z" fill="currentColor" opacity=".18"/>
      <path d="M7 13h50v38H7zM7 26h50M7 39h50M20 13v13M44 13v13M32 26v13M20 39v12M44 39v12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
    </svg>`,
  player: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M24 25h16l6 27H18z" fill="currentColor"/>
      <path d="M23 22c0-9 18-9 18 0v5H23z" fill="#ffd88f"/>
      <path d="M20 24h24l-4-12H24z" fill="#f3c54b"/>
      <path d="M42 27l11-9M48 18l6 6" fill="none" stroke="#f8efe0" stroke-width="5" stroke-linecap="round"/>
      <path d="M27 28h10" stroke="#162025" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  monster: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 29c0-13 36-13 36 0v14c0 9-7 15-18 15s-18-6-18-15z" fill="currentColor"/>
      <path d="M16 25L8 13l18 8M48 25l8-12-18 8" fill="currentColor"/>
      <path d="M23 37h.1M41 37h.1" stroke="#fff3d6" stroke-width="8" stroke-linecap="round"/>
      <path d="M27 48l5-4 5 4" fill="none" stroke="#fff3d6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  potion: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M25 8h14v12H25z" fill="#d6f5ff"/>
      <path d="M22 20h20l7 10v18c0 6-5 10-11 10H26c-6 0-11-4-11-10V30z" fill="currentColor"/>
      <path d="M18 38h28v10c0 4-4 7-8 7H26c-4 0-8-3-8-7z" fill="#77e38a"/>
      <path d="M32 34v16M24 42h16" stroke="#fff8dc" stroke-width="5" stroke-linecap="round"/>
      <path d="M24 8h16" stroke="#fff8dc" stroke-width="5" stroke-linecap="round"/>
    </svg>`,
  chest: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M12 29h40v24H12z" fill="currentColor"/>
      <path d="M15 20h34c4 0 7 3 7 7v5H8v-5c0-4 3-7 7-7z" fill="#f0a33a"/>
      <path d="M8 33h48M32 21v31M27 37h10v9H27z" fill="none" stroke="#fff0b3" stroke-width="5" stroke-linejoin="round"/>
    </svg>`,
  keyChest: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M12 30h40v23H12z" fill="currentColor"/>
      <path d="M15 20h34c4 0 7 3 7 7v5H8v-5c0-4 3-7 7-7z" fill="#f0a33a"/>
      <path d="M32 21v31M8 33h48" fill="none" stroke="#fff0b3" stroke-width="5" stroke-linecap="round"/>
      <path d="M25 43a7 7 0 1 1 5 7l-6 6h-5v-5l5-5" fill="none" stroke="#fff8dc" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  stairs: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M10 51h44v-9H43v-9H32v-9H21v-9H10z" fill="currentColor"/>
      <path d="M44 13l8 8-8 8M52 21H36" fill="none" stroke="#fff8dc" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M10 51h44M21 42h33M32 33h22M43 24h11" stroke="#2b173f" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  restart: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.68M20 4v4.68h-4.68" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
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
    key: false,
    kills: 0,
    requiredKills: 2,
    turn: 0,
    best: readBestScore(),
  };
  buildFloor("Fresh run. Find the key, drop enough monsters, then reach the stairs.");
}

function buildFloor(nextMessage) {
  tiles = Array.from({ length: size * size }, () => ({ type: "empty" }));
  player = { x: 0, y: 0 };
  state.key = false;
  state.kills = 0;
  state.requiredKills = Math.min(6, 2 + Math.floor(state.floor / 2));

  const route = makeRoute();
  const routeKeys = new Set(route.map(pointKey));
  const dangerSpots = route.slice(2, -2).filter((_, index) => index % 2 === 1);
  const forcedMonsters = Math.min(state.requiredKills, dangerSpots.length);

  setTile(size - 1, size - 1, "stairs");
  scatterWalls(routeKeys, 8 + Math.min(9, state.floor * 2));

  for (let i = 0; i < forcedMonsters; i += 1) {
    const spot = dangerSpots[Math.floor((i + 1) * dangerSpots.length / (forcedMonsters + 1))];
    setTile(spot.x, spot.y, "monster", makeMonster(true));
  }

  const keySpot = route[Math.max(2, route.length - 3)];
  setTile(keySpot.x, keySpot.y, "keyChest");

  scatter("monster", 7 + state.floor * 2, routeKeys);
  scatter("potion", 2 + Number(state.floor % 3 === 0), routeKeys);
  scatter("chest", 3, routeKeys);
  render(nextMessage);
}

function makeRoute() {
  const route = [{ x: 0, y: 0 }];
  let x = 0;
  let y = 0;

  while (x < size - 1 || y < size - 1) {
    const options = [];
    if (x < size - 1) options.push({ x: x + 1, y });
    if (y < size - 1) options.push({ x, y: y + 1 });
    const next = options[randomInt(0, options.length - 1)];
    x = next.x;
    y = next.y;
    route.push({ x, y });
  }

  return route;
}

function scatterWalls(routeKeys, count) {
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 400) {
    attempts += 1;
    const x = randomInt(0, size - 1);
    const y = randomInt(0, size - 1);
    if (routeKeys.has(pointKey({ x, y })) || isReserved(x, y)) continue;
    if (getTile(x, y).type !== "empty") continue;
    setTile(x, y, "wall");
    placed += 1;
  }
}

function scatter(type, count, routeKeys) {
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 500) {
    attempts += 1;
    const x = randomInt(0, size - 1);
    const y = randomInt(0, size - 1);
    if (isReserved(x, y)) continue;
    if (type === "chest" && routeKeys.has(pointKey({ x, y }))) continue;
    if (getTile(x, y).type !== "empty") continue;
    setTile(x, y, type, type === "monster" ? makeMonster(false) : undefined);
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

  const acted = resolvePlayerMove(nextX, nextY);
  if (!acted || !state.alive) return;
  state.turn += 1;
  moveMonsters();
  render();
}

function resolvePlayerMove(nextX, nextY) {
  const target = getTile(nextX, nextY);

  if (target.type === "wall") {
    render("Blocked. The wall wins this round.");
    flash(nextX, nextY);
    return false;
  }

  if (target.type === "monster") {
    return fightMonster(nextX, nextY);
  }

  if (target.type === "potion") drinkPotion(nextX, nextY);
  if (target.type === "chest") openChest(nextX, nextY);
  if (target.type === "keyChest") openKeyChest(nextX, nextY);
  if (target.type === "stairs") return tryDescend();

  player = { x: nextX, y: nextY };
  return true;
}

function fightMonster(x, y) {
  const tile = getTile(x, y);
  const monster = tile.monster;
  const heroDamage = state.attack + randomInt(0, 2);
  monster.hp -= heroDamage;

  if (monster.hp <= 0) {
    state.kills += 1;
    state.score += monster.guardian ? 18 + state.floor * 5 : 10 + state.floor * 4;
    setTile(x, y, "empty");
    player = { x, y };
    flash(x, y);
    render(`Monster down. ${Math.max(0, state.requiredKills - state.kills)} more seal ${state.requiredKills - state.kills === 1 ? "mark" : "marks"} needed.`);
    return true;
  }

  takeDamage(monster.damage, `You hit for ${heroDamage}, but it claws back for ${monster.damage}.`);
  flash(x, y);
  return state.alive;
}

function drinkPotion(x, y) {
  const healed = randomInt(3, 5);
  state.hp = Math.min(maxHp, state.hp + healed);
  state.score += 4;
  setTile(x, y, "empty");
  render(`Potion +${healed} HP. Quick sip, back to it.`);
}

function openChest(x, y) {
  if (Math.random() > 0.4) {
    state.attack += 1;
    state.score += 12;
    render("Chest found: sharper blade. ATK +1.");
  } else {
    const points = randomInt(15, 28);
    state.score += points;
    render(`Chest found: ${points} glittering points.`);
  }
  setTile(x, y, "empty");
}

function openKeyChest(x, y) {
  state.key = true;
  state.attack += Number(state.floor % 2 === 0);
  state.score += 18 + state.floor * 2;
  setTile(x, y, "empty");
  render("Key chest opened. The stairs will answer after enough monsters fall.");
}

function tryDescend() {
  if (!state.key) {
    render("The stairs are locked. Find the key chest first.");
    flash(size - 1, size - 1);
    return false;
  }
  if (state.kills < state.requiredKills) {
    render(`A monster seal blocks the stairs. Defeat ${state.requiredKills - state.kills} more.`);
    flash(size - 1, size - 1);
    return false;
  }
  descend();
  return false;
}

function descend() {
  state.floor += 1;
  state.score += 30 + state.floor * 5;
  state.hp = Math.min(maxHp, state.hp + 2);
  buildFloor(`Floor ${state.floor}. More monsters, thicker walls, meaner bites.`);
}

function moveMonsters() {
  const monsters = [];
  tiles.forEach((tile, index) => {
    if (tile.type !== "monster") return;
    monsters.push({ x: index % size, y: Math.floor(index / size), monster: tile.monster });
  });

  shuffle(monsters).forEach(({ x, y, monster }) => {
    if (getTile(x, y).monster !== monster || !state.alive) return;
    if (distance({ x, y }, player) === 1) {
      takeDamage(monster.damage, `${monster.guardian ? "Guardian" : "Monster"} strikes between moves for ${monster.damage}.`);
      flash(player.x, player.y);
      return;
    }

    const shouldChase = distance({ x, y }, player) <= 5 + Math.floor(state.floor / 3);
    const candidates = getDirections()
      .map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
      .filter(canMonsterMoveTo);
    if (!candidates.length) return;

    const next = shouldChase
      ? candidates.sort((a, b) => distance(a, player) - distance(b, player))[0]
      : candidates[randomInt(0, candidates.length - 1)];

    setTile(x, y, "empty");
    setTile(next.x, next.y, "monster", monster);
  });
}

function canMonsterMoveTo({ x, y }) {
  return isInside(x, y) && getTile(x, y).type === "empty" && !(player.x === x && player.y === y);
}

function takeDamage(amount, nextMessage) {
  state.hp -= amount;
  if (state.hp <= 0) {
    endRun();
    return;
  }
  render(nextMessage);
}

function makeMonster(guardian) {
  const floorPower = state.floor - 1;
  return {
    hp: randomInt(4, 6) + Math.floor(floorPower * 1.4) + Number(guardian) * 2,
    damage: randomInt(1, 3) + Math.floor(floorPower / 2) + Number(guardian),
    guardian,
  };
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
    const x = index % size;
    const y = Math.floor(index / size);
    const visibleType = player.x === x && player.y === y ? "player" : tile.type;
    const cell = document.createElement("div");
    cell.className = `tile ${visibleType}`;
    cell.innerHTML = icons[visibleType];
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", tileLabels[visibleType]);
    cell.dataset.index = index;
    board.appendChild(cell);
  });

  hpValue.textContent = state.hp;
  attackValue.textContent = state.attack;
  floorValue.textContent = state.floor;
  scoreValue.textContent = state.score;
  bestValue.textContent = state.best;
  restartButton.innerHTML = icons.restart;
  document.querySelectorAll(".legend-icon").forEach((icon) => {
    icon.innerHTML = icons[icon.dataset.type];
  });
  if (nextMessage) message.textContent = nextMessage;
}

function flash(x, y) {
  const cell = board.children[indexOf(x, y)];
  if (!cell) return;
  cell.classList.add("hit");
  window.setTimeout(() => cell.classList.remove("hit"), 120);
}

function getTile(x, y) {
  return tiles[indexOf(x, y)];
}

function setTile(x, y, type, monster) {
  tiles[indexOf(x, y)] = monster ? { type, monster } : { type };
}

function indexOf(x, y) {
  return y * size + x;
}

function isInside(x, y) {
  return x >= 0 && x < size && y >= 0 && y < size;
}

function isReserved(x, y) {
  return (x === 0 && y === 0) || (x === size - 1 && y === size - 1);
}

function pointKey({ x, y }) {
  return `${x},${y}`;
}

function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function getDirections() {
  return [[0, -1], [-1, 0], [0, 1], [1, 0]];
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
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
