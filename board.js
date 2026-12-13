// board.js — the Lantern Bridge map: terrain, movement costs, line of sight.
export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;

// Legend: . meadow  F emberpine forest  H hill  ~ river  = bridge  # ruin wall  R road
const MAP_ROWS = [
  "..F...~~..F.",
  ".F..H.~~.H..",
  "....F.~~..#.",
  ".H....~~.F..",
  "..RRRR==RRR.",
  "....F.~~....",
  ".F....~~.H#.",
  "..H.F.~~..F.",
  "...F..~~....",
];

export const TERRAIN = {
  ".": { name: "Meadow", cost: 1, cover: 0, aim: 0, passable: true },
  R: { name: "Lantern road", cost: 1, cover: 0, aim: 0, passable: true },
  "=": { name: "Lantern bridge", cost: 1, cover: 0, aim: 0, passable: true },
  F: { name: "Emberpine forest", cost: 2, cover: 25, aim: 0, passable: true },
  H: { name: "Hill", cost: 2, cover: 10, aim: 15, passable: true },
  "~": { name: "River", cost: 99, cover: 0, aim: 0, passable: false },
  "#": { name: "Ruin wall", cost: 99, cover: 0, aim: 0, passable: false },
};

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[MAP_ROWS[y][x]];
}
export function terrainChar(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return "#";
  return MAP_ROWS[y][x];
}
export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}
export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}
export function key(x, y) {
  return x + "," + y;
}

// Dijkstra over terrain costs. Allies may be passed through, enemies block,
// nobody may stop on an occupied tile.
export function reachableTiles(unit, units) {
  const occupied = new Map();
  for (const u of units) if (u.hp > 0 && u !== unit) occupied.set(key(u.x, u.y), u);
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    if (cur.d > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const t = terrainAt(nx, ny);
      if (!t.passable) continue;
      const blocker = occupied.get(key(nx, ny));
      if (blocker && blocker.side !== unit.side) continue;
      const nd = cur.d + t.cost;
      if (nd > unit.mov) continue;
      if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(cur.x, cur.y));
        queue.push({ x: nx, y: ny, d: nd });
      }
    }
  }
  const stops = new Map();
  for (const [k, d] of dist) {
    if (!occupied.has(k)) stops.set(k, d);
  }
  return { stops, prev };
}

export function pathTo(prev, unit, tx, ty) {
  const path = [];
  let k = key(tx, ty);
  const start = key(unit.x, unit.y);
  while (k && k !== start) {
    const [x, y] = k.split(",").map(Number);
    path.unshift({ x, y });
    k = prev.get(k);
  }
  return path;
}

// Ruin walls block ranged shots; forest and hills do not.
export function hasLineOfSight(a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 64; guard++) {
    if (x === b.x && y === b.y) return true;
    if (!(x === a.x && y === a.y) && terrainChar(x, y) === "#") return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

// Every tile a unit could strike from any tile it can reach this activation:
// the red threat ring drawn around the blue movement area.
export function threatTiles(unit, units) {
  const { stops } = reachableTiles(unit, units);
  const threat = new Set();
  for (const k of stops.keys()) {
    const [sx, sy] = k.split(",").map(Number);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const d = Math.abs(x - sx) + Math.abs(y - sy);
        if (d >= unit.rangeMin && d <= unit.rangeMax) threat.add(key(x, y));
      }
    }
  }
  return threat;
}

export function tilesInRange(unit, units) {
  const out = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= unit.rangeMin && d <= unit.rangeMax && hasLineOfSight(unit, { x, y })) {
        out.push({ x, y });
      }
    }
  }
  return out;
}
