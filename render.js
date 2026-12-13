// render.js — canvas painting: terrain, range overlays, unit silhouettes.
import { COLS, ROWS, TILE, terrainChar, key } from "./board.js";

const PLAYER = "#3fa7ff";
const ENEMY = "#ff5a4e";

function tileSeed(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function drawTerrain(ctx, x, y) {
  const px = x * TILE, py = y * TILE;
  const c = terrainChar(x, y);
  const r = tileSeed(x, y);
  const checker = (x + y) % 2 === 0;
  if (c === "~") {
    ctx.fillStyle = checker ? "#1d5f8a" : "#1a567e";
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = "rgba(190,230,255,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18 + r * 6;
      ctx.moveTo(px + 6, wy);
      ctx.quadraticCurveTo(px + 20, wy - 5, px + 34, wy);
      ctx.quadraticCurveTo(px + 46, wy + 5, px + 58, wy);
    }
    ctx.stroke();
    return;
  }
  if (c === "=") {
    ctx.fillStyle = "#8a6844";
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = "#a37c50";
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 3, py + 4 + i * 15, TILE - 6, 11);
    ctx.fillStyle = "#ffd76a";
    ctx.beginPath(); ctx.arc(px + 8, py + 8, 4, 0, 7); ctx.arc(px + TILE - 8, py + TILE - 8, 4, 0, 7); ctx.fill();
    return;
  }
  ctx.fillStyle = checker ? "#3d6b35" : "#386331";
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = "rgba(255,255,200,0.10)";
  for (let i = 0; i < 5; i++) {
    const gx = px + 6 + tileSeed(x * 7 + i, y) * 52;
    const gy = py + 8 + tileSeed(x, y * 7 + i) * 48;
    ctx.fillRect(gx, gy, 2, 5);
  }
  if (c === "R") {
    ctx.fillStyle = "#9b825e";
    ctx.fillRect(px, py + 18, TILE, 28);
    ctx.fillStyle = "rgba(70,50,30,0.35)";
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + i * 15, py + 24 + (i % 2) * 12, 8, 4);
  }
  if (c === "F") {
    for (const [ox, oy, s] of [[18, 40, 1], [42, 34, 0.85], [30, 50, 0.7]]) {
      ctx.fillStyle = "#5a3d22";
      ctx.fillRect(px + ox - 2, py + oy, 4, 12);
      ctx.fillStyle = "#1e4d2a";
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 30 * s);
      ctx.lineTo(px + ox - 14 * s, py + oy + 2);
      ctx.lineTo(px + ox + 14 * s, py + oy + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ff9a3c";
      ctx.beginPath(); ctx.arc(px + ox, py + oy - 30 * s, 2.6, 0, 7); ctx.fill();
    }
  }
  if (c === "H") {
    ctx.fillStyle = "#7d7a52";
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 52); ctx.lineTo(px + 32, py + 14); ctx.lineTo(px + 58, py + 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a8a37a";
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 14); ctx.lineTo(px + 42, py + 32); ctx.lineTo(px + 24, py + 32);
    ctx.closePath(); ctx.fill();
  }
  if (c === "#") {
    ctx.fillStyle = "#5c5f6b";
    ctx.fillRect(px + 4, py + 10, TILE - 8, TILE - 14);
    ctx.fillStyle = "#767b8a";
    ctx.fillRect(px + 4, py + 10, TILE - 8, 10);
    ctx.fillRect(px + 10, py + 30, 16, 8);
    ctx.fillRect(px + 36, py + 42, 14, 8);
    ctx.strokeStyle = "#33363f";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 4, py + 10, TILE - 8, TILE - 14);
  }
}

// Each class gets its own silhouette so the board reads at thumbnail size.
function drawFigure(ctx, unit, cx, cy) {
  const side = unit.side === "player" ? PLAYER : ENEMY;
  const dark = unit.side === "player" ? "#123a5e" : "#5e1712";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#10131c";
  // cloak / body
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx - 13, cy + 18);
  ctx.lineTo(cx + 13, cy + 18);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // head
  ctx.fillStyle = "#f2c99a";
  ctx.beginPath(); ctx.arc(cx, cy - 17, 8, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = side;
  ctx.strokeStyle = side;
  switch (unit.cls) {
    case "knight": // tower shield + sword
      ctx.fillRect(cx - 20, cy - 8, 15, 26);
      ctx.strokeStyle = "#10131c"; ctx.strokeRect(cx - 20, cy - 8, 15, 26);
      ctx.strokeStyle = "#e8eef7"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 12, cy + 8); ctx.lineTo(cx + 24, cy - 16); ctx.stroke();
      ctx.fillStyle = "#ffd76a"; ctx.fillRect(cx - 8, cy - 27, 16, 6);
      break;
    case "archer": // hood + bow arc
      ctx.beginPath(); ctx.arc(cx, cy - 18, 11, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = "#caa06a"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx + 16, cy - 2, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = "#e8eef7"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx + 21.5, cy - 18); ctx.lineTo(cx + 21.5, cy + 14); ctx.stroke();
      break;
    case "pyromancer": // tall hat + ember orb
      ctx.beginPath();
      ctx.moveTo(cx, cy - 42); ctx.lineTo(cx - 12, cy - 20); ctx.lineTo(cx + 12, cy - 20);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ff9a3c";
      ctx.beginPath(); ctx.arc(cx + 19, cy - 14, 7, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffe3a3";
      ctx.beginPath(); ctx.arc(cx + 19, cy - 14, 3.5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 16, cy + 16); ctx.lineTo(cx + 19, cy - 8); ctx.stroke();
      break;
    case "cleric": // lantern held high
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 10, cy + 4); ctx.lineTo(cx + 20, cy - 18); ctx.stroke();
      ctx.fillStyle = "#ffd76a";
      ctx.fillRect(cx + 14, cy - 30, 13, 15);
      ctx.strokeStyle = "#10131c"; ctx.lineWidth = 2; ctx.strokeRect(cx + 14, cy - 30, 13, 15);
      ctx.fillStyle = "#fff3c4"; ctx.fillRect(cx + 17, cy - 27, 7, 9);
      break;
    case "scout": // hood + twin daggers
      ctx.beginPath(); ctx.arc(cx, cy - 18, 11, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.strokeStyle = "#e8eef7"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx - 12, cy + 6); ctx.lineTo(cx - 22, cy - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 12, cy + 6); ctx.lineTo(cx + 22, cy - 8); ctx.stroke();
      break;
    case "brute": // horns + club, wider body
      ctx.fillStyle = dark;
      ctx.fillRect(cx - 17, cy - 6, 34, 25);
      ctx.strokeStyle = "#f2e3c4"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 8, cy - 23); ctx.lineTo(cx - 18, cy - 32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 8, cy - 23); ctx.lineTo(cx + 18, cy - 32); ctx.stroke();
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx + 16, cy + 10); ctx.lineTo(cx + 27, cy - 14); ctx.stroke();
      break;
    case "skirmisher": // spear diagonal
      ctx.strokeStyle = "#caa06a"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 18, cy + 16); ctx.lineTo(cx + 20, cy - 24); ctx.stroke();
      ctx.fillStyle = "#e8eef7";
      ctx.beginPath();
      ctx.moveTo(cx + 26, cy - 30); ctx.lineTo(cx + 16, cy - 26); ctx.lineTo(cx + 21, cy - 18);
      ctx.closePath(); ctx.fill();
      break;
    case "hexer": // antler crown + green orb
      ctx.strokeStyle = "#d8cfb8"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 6, cy - 24); ctx.lineTo(cx - 14, cy - 36); ctx.lineTo(cx - 8, cy - 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 6, cy - 24); ctx.lineTo(cx + 14, cy - 36); ctx.lineTo(cx + 8, cy - 34); ctx.stroke();
      ctx.fillStyle = "#7dff9a";
      ctx.beginPath(); ctx.arc(cx + 18, cy - 10, 6, 0, 7); ctx.fill();
      break;
    case "warlord": // crown + cinder axe
      ctx.fillStyle = "#ffd76a";
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy - 22); ctx.lineTo(cx - 11, cy - 33); ctx.lineTo(cx - 4, cy - 26);
      ctx.lineTo(cx, cy - 35); ctx.lineTo(cx + 4, cy - 26); ctx.lineTo(cx + 11, cy - 33);
      ctx.lineTo(cx + 11, cy - 22); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 15, cy + 16); ctx.lineTo(cx + 20, cy - 18); ctx.stroke();
      ctx.fillStyle = "#ff7a3c";
      ctx.beginPath(); ctx.arc(cx + 24, cy - 16, 9, -1.2, 1.2); ctx.lineTo(cx + 20, cy - 16); ctx.fill();
      break;
  }
}

export function drawBoard(ctx, state, now) {
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(ctx, x, y);

  // threat ring first (thin red), movement area over it (blue, translucent)
  if (state.threat) {
    ctx.fillStyle = "rgba(255,70,55,0.34)";
    for (const k of state.threat) {
      const [x, y] = k.split(",").map(Number);
      if (state.moveTiles && state.moveTiles.has(k)) continue;
      ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (state.moveTiles) {
    ctx.fillStyle = "rgba(70,160,255,0.42)";
    for (const k of state.moveTiles.keys()) {
      const [x, y] = k.split(",").map(Number);
      ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (state.targetTiles) {
    ctx.strokeStyle = "#ff4637";
    ctx.lineWidth = 3;
    for (const t of state.targetTiles) ctx.strokeRect(t.x * TILE + 4, t.y * TILE + 4, TILE - 8, TILE - 8);
  }
  if (state.abilityTiles) {
    ctx.fillStyle = "rgba(255,190,60,0.45)";
    for (const t of state.abilityTiles) ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
  }
  // grid
  ctx.strokeStyle = "rgba(10,16,12,0.35)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * TILE, 0); ctx.lineTo(x * TILE, ROWS * TILE); ctx.stroke(); }
  for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * TILE); ctx.lineTo(COLS * TILE, y * TILE); ctx.stroke(); }

  // keyboard cursor
  if (state.cursor) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(state.cursor.x * TILE + 3, state.cursor.y * TILE + 3, TILE - 6, TILE - 6);
    ctx.setLineDash([]);
  }

  for (const unit of state.units) {
    if (unit.hp <= 0) continue;
    const cx = unit.x * TILE + TILE / 2, cy = unit.y * TILE + TILE / 2 + 4;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(cx, cy + 20, 17, 6, 0, 0, 7); ctx.fill();
    if (state.active === unit) {
      const pulse = 3 + Math.sin(now / 220) * 1.6;
      ctx.strokeStyle = "#ffd76a";
      ctx.lineWidth = pulse;
      ctx.beginPath(); ctx.ellipse(cx, cy + 20, 24, 9, 0, 0, 7); ctx.stroke();
    }
    ctx.save();
    if (unit.acted && state.active !== unit) ctx.globalAlpha = 0.55;
    drawFigure(ctx, unit, cx, cy);
    ctx.restore();
    // class badge
    ctx.fillStyle = unit.side === "player" ? PLAYER : ENEMY;
    ctx.beginPath(); ctx.arc(unit.x * TILE + 12, unit.y * TILE + 12, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = "#10131c"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(unit.glyph, unit.x * TILE + 12, unit.y * TILE + 13);
    // hp bar + numbers
    const bw = 46, bx = cx - bw / 2, by = unit.y * TILE + TILE - 11;
    ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fillRect(bx - 1, by - 1, bw + 2, 9);
    ctx.fillStyle = unit.hp > unit.maxHp * 0.35 ? "#57d95e" : "#ff5a4e";
    ctx.fillRect(bx, by, bw * (unit.hp / unit.maxHp), 7);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.fillText(unit.hp + "/" + unit.maxHp, cx, by + 3.5);
    if (unit.guarding) {
      ctx.strokeStyle = "#9ad1ff"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy - 2, 26, 0, 7); ctx.stroke();
    }
    if (unit.burning > 0) {
      ctx.fillStyle = "#ff9a3c";
      ctx.beginPath(); ctx.arc(cx + 22, cy - 26, 6, 0, 7); ctx.fill();
    }
  }

  // floating combat text
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.textAlign = "center";
  state.floaters = state.floaters.filter((f) => now - f.born < 1500);
  for (const f of state.floaters) {
    const age = (now - f.born) / 1500;
    ctx.globalAlpha = 1 - age * 0.7;
    ctx.strokeStyle = "#10131c"; ctx.lineWidth = 4;
    const fx = f.x * TILE + TILE / 2, fy = f.y * TILE + 16 - age * 26;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;
  void key;
}
