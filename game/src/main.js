// main.js — Emberfall Tactics: turn order, activation flow and side panels.
// Hold the Lantern Bridge: break Varg's toll-band before round 10 ends.
import { COLS, ROWS, TILE, reachableTiles, threatTiles, tilesInRange, terrainAt, manhattan, key, pathTo } from "./board.js";
import { buildWarbands } from "./units.js";
import { previewAttack, inWeaponRange, resolveAttack, resolveAbility, tickBurning, resetRng } from "./combat.js";
import { planActivation, chooseAbility, describePlan } from "./ai.js";
import { drawBoard } from "./render.js";
import { attachInput } from "./input.js";

const MAX_ROUND = 10;
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const el = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = {
  units: [], round: 1, order: [], turnIdx: 0, active: null,
  phase: "player", mode: "move", busy: false, winner: null,
  moveTiles: null, movePrev: null, threat: null, targetTiles: null,
  abilityTiles: null, hover: null, cursor: { x: 3, y: 5 },
  inspected: null, shadowBonus: false, log: [], floaters: [], epoch: 0,
};
window.emberfallState = state;

function alive(side) { return state.units.filter((u) => u.hp > 0 && u.side === side); }
function unitAt(x, y) { return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y); }

function startBattle() {
  state.epoch++; // any async enemy turn from the old battle stops here
  resetRng();
  state.units = buildWarbands();
  state.round = 1;
  state.winner = null;
  state.busy = false;
  state.floaters = [];
  state.log = [
    "Varg's toll-band holds the Lantern Bridge.",
    "Break the warband before round " + MAX_ROUND + " ends!",
  ];
  el("banner").className = "banner hidden";
  startRound();
}

function startRound() {
  for (const u of state.units) {
    u.acted = false;
    u.cursed = false;
    u.rallied = 0;
    u.initiative = u.spd * 10 + (u.side === "player" ? 5 : 0);
  }
  state.order = state.units.filter((u) => u.hp > 0)
    .sort((a, b) => b.initiative - a.initiative);
  state.turnIdx = 0;
  state.log.push("— Round " + state.round + " —");
  nextActivation();
}

function checkEnd() {
  if (alive("enemy").length === 0) return finish("player",
    "VICTORY — the Lantern Bridge is free!",
    "Varg's toll-band is broken in round " + state.round + ". The road east is open.");
  if (alive("player").length === 0) return finish("enemy",
    "DEFEAT — the lantern goes out",
    "The Lantern Guard has fallen. Varg keeps his toll another winter.");
  if (state.round > MAX_ROUND) return finish("enemy",
    "DEFEAT — night falls on the bridge",
    "Round " + MAX_ROUND + " ended with the toll-band unbroken.");
  return false;
}

function finish(winner, title, text) {
  state.winner = winner;
  state.phase = "over";
  state.moveTiles = state.threat = state.targetTiles = state.abilityTiles = null;
  const banner = el("banner");
  banner.className = "banner " + winner;
  banner.innerHTML = "<h2>" + title + "</h2><p>" + text + "</p>" +
    "<button id='again'>Play again (R)</button>";
  el("again").addEventListener("click", startBattle);
  refreshPanels();
  return true;
}

async function nextActivation() {
  if (checkEnd()) return;
  while (state.turnIdx < state.order.length && state.order[state.turnIdx].hp <= 0) {
    state.turnIdx++;
  }
  if (state.turnIdx >= state.order.length) {
    state.round++;
    if (checkEnd()) return;
    startRound();
    return;
  }
  const unit = state.order[state.turnIdx];
  state.active = unit;
  state.inspected = unit;
  state.cursor = { x: unit.x, y: unit.y };
  state.mode = "move";
  state.shadowBonus = false;
  unit.guarding = false;
  unit.moved = false;
  if (unit.cooldown > 0) unit.cooldown--;
  tickBurning(state, unit);
  if (unit.hp <= 0) { endActivation(); return; }
  if (unit.side === "player") {
    state.phase = "player";
    showMoveOverlay(unit);
  } else {
    state.phase = "enemy";
    state.moveTiles = state.threat = state.targetTiles = state.abilityTiles = null;
    refreshPanels();
    await sleep(750);
    await runEnemy(unit);
  }
  refreshPanels();
}

function showMoveOverlay(unit) {
  if (!unit.moved) {
    const reach = reachableTiles(unit, state.units);
    state.moveTiles = reach.stops;
    state.movePrev = reach.prev;
    state.threat = threatTiles(unit, state.units);
  } else {
    state.moveTiles = null;
    state.threat = null;
  }
  state.targetTiles = tilesInRange(unit, state.units)
    .filter((t) => { const u = unitAt(t.x, t.y); return u && u.side === "enemy"; });
  state.abilityTiles = null;
}

async function animatePath(unit, path) {
  for (const step of path) {
    unit.x = step.x; unit.y = step.y;
    await sleep(110);
  }
}

async function moveActiveTo(x, y) {
  const unit = state.active;
  state.busy = true;
  state.moveTiles = state.threat = null;
  await animatePath(unit, pathTo(state.movePrev, unit, x, y));
  unit.moved = true;
  state.busy = false;
  state.log.push(unit.name + " moves to the " + terrainAt(x, y).name.toLowerCase() + ".");
  showMoveOverlay(unit);
  refreshPanels();
}

async function playerAttack(target) {
  const unit = state.active;
  state.busy = true;
  state.targetTiles = state.moveTiles = state.threat = state.abilityTiles = null;
  const bonus = state.shadowBonus
    ? (state.units.some((u) => u.hp > 0 && u.side === "player" && u !== unit &&
        manhattan(u, target) === 1) ? 6 : 3)
    : 0;
  if (bonus) state.log.push(unit.name + " strikes from the shadows (+" + bonus + ")!");
  resolveAttack(state, unit, target, { bonusDamage: bonus, burn: unit.cls === "pyromancer" });
  refreshPanels();
  await sleep(650);
  state.busy = false;
  endActivation();
}

function endActivation() {
  if (state.active) {
    state.active.acted = true;
    state.active.mov = state.active.baseMov;
  }
  state.turnIdx++;
  nextActivation();
}

async function runEnemy(unit) {
  const epoch = state.epoch;
  if (state.winner) return;
  state.busy = true;
  const plan = planActivation(state, unit);
  state.log.push(describePlan(unit, plan));
  refreshPanels();
  if (plan && (plan.x !== unit.x || plan.y !== unit.y)) {
    await animatePath(unit, plan.path);
  }
  unit.moved = true;
  const ability = plan ? chooseAbility(state, unit, plan) : null;
  await sleep(350);
  if (epoch !== state.epoch) return;
  if (ability) {
    resolveAbility(state, unit, ability.target);
  } else if (plan && plan.target && plan.target.hp > 0 && inWeaponRange(unit, plan.target)) {
    resolveAttack(state, unit, plan.target, {});
  } else {
    state.log.push(unit.name + " holds position.");
  }
  refreshPanels();
  await sleep(650);
  if (epoch !== state.epoch) return;
  state.busy = false;
  endActivation();
}

// ---- player intents -------------------------------------------------------
function onTile(tile) {
  if (state.busy || state.phase !== "player" || state.winner) return;
  const unit = state.active;
  state.cursor = tile;
  const clicked = unitAt(tile.x, tile.y);

  if (state.mode === "ability") return onAbilityTile(tile, clicked);
  if (state.mode === "shadow") {
    if (state.moveTiles && state.moveTiles.has(key(tile.x, tile.y))) {
      state.mode = "move";
      state.shadowBonus = true;
      unit.cooldown = unit.abilityCd;
      moveActiveTo(tile.x, tile.y).then(() => {
        unit.moved = false; // shadowstep is free: she may still reposition? no—strike now
        unit.moved = true;
        showMoveOverlay(unit);
        refreshPanels();
      });
    }
    return;
  }
  if (clicked && clicked.side === "enemy" && inWeaponRange(unit, clicked)) {
    playerAttack(clicked);
    return;
  }
  if (!unit.moved && state.moveTiles && state.moveTiles.has(key(tile.x, tile.y)) &&
      !(tile.x === unit.x && tile.y === unit.y)) {
    moveActiveTo(tile.x, tile.y);
    return;
  }
  if (clicked) state.inspected = clicked;
  refreshPanels();
}

async function onAbilityTile(tile, clicked) {
  const unit = state.active;
  state.mode = "move";
  state.abilityTiles = null;
  if (unit.cls === "archer") {
    const d = manhattan(unit, tile);
    if (d >= 2 && d <= 4) {
      state.busy = true;
      resolveAbility(state, unit, tile);
      refreshPanels();
      await sleep(650);
      state.busy = false;
      endActivation();
      return;
    }
  } else if (clicked) {
    const ok = unit.cls === "cleric"
      ? clicked.side === "player" && manhattan(unit, clicked) <= 3
      : clicked.side === "enemy" && manhattan(unit, clicked) <= 2;
    if (ok) {
      state.busy = true;
      resolveAbility(state, unit, clicked);
      refreshPanels();
      await sleep(650);
      state.busy = false;
      endActivation();
      return;
    }
  }
  state.log.push("Ability cancelled.");
  showMoveOverlay(unit);
  refreshPanels();
}

async function onAbility() {
  if (state.busy || state.phase !== "player" || state.winner) return;
  const unit = state.active;
  if (unit.cooldown > 0) {
    state.log.push(unit.ability + " is cooling down (" + unit.cooldown + " rounds).");
    refreshPanels();
    return;
  }
  if (unit.cls === "knight") {
    state.busy = true;
    resolveAbility(state, unit, unit);
    refreshPanels();
    await sleep(600);
    state.busy = false;
    endActivation();
    return;
  }
  if (unit.cls === "scout") {
    const saved = unit.mov;
    unit.mov = 4;
    const reach = reachableTiles(unit, state.units);
    unit.mov = saved;
    state.moveTiles = reach.stops;
    state.movePrev = reach.prev;
    state.threat = null;
    state.mode = "shadow";
    state.log.push("Shadowstep: pick a tile up to 4 away, then strike.");
    refreshPanels();
    return;
  }
  state.mode = "ability";
  state.moveTiles = state.threat = null;
  if (unit.cls === "archer") {
    state.abilityTiles = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = manhattan(unit, { x, y });
      if (d >= 2 && d <= 4) state.abilityTiles.push({ x, y });
    }
    state.log.push("Arrow Volley: pick the centre of the 3x3 rain.");
  } else if (unit.cls === "cleric") {
    state.abilityTiles = alive("player")
      .filter((u) => manhattan(unit, u) <= 3).map((u) => ({ x: u.x, y: u.y }));
    state.log.push("Mend: pick an ally within 3 tiles.");
  } else {
    state.abilityTiles = alive("enemy")
      .filter((u) => manhattan(unit, u) <= 2).map((u) => ({ x: u.x, y: u.y }));
    state.log.push("Ember Nova: pick an enemy within 2 tiles.");
  }
  refreshPanels();
}

function onWait() {
  if (state.busy || state.phase !== "player" || state.winner) return;
  state.log.push(state.active.name + " waits, watching the bridge.");
  endActivation();
}

// ---- panels ---------------------------------------------------------------
function unitCard(u) {
  if (!u) return "";
  const tile = terrainAt(u.x, u.y);
  return "<h3><span class='badge " + u.side + "'>" + u.glyph + "</span> " + u.name +
    " <small>" + u.label + "</small></h3>" +
    "<div class='stats'>" +
    "<span>HP <b>" + u.hp + "/" + u.maxHp + "</b></span>" +
    "<span>ATK <b>" + (u.atk + u.rallied) + "</b></span>" +
    "<span>DEF <b>" + u.def + "</b></span>" +
    "<span>MOV <b>" + u.mov + "</b></span>" +
    "<span>RNG <b>" + (u.rangeMin === u.rangeMax ? u.rangeMax : u.rangeMin + "-" + u.rangeMax) + "</b></span>" +
    "</div>" +
    "<p class='weapon'>" + u.weapon + " · standing on " + tile.name +
    (tile.cover ? " (cover -" + tile.cover + "% to be hit)" : "") +
    (tile.aim ? " (aim +" + tile.aim + "%)" : "") + "</p>" +
    "<p class='ability'><b>" + u.ability + "</b>" +
    (u.cooldown > 0 ? " (cooldown " + u.cooldown + ")" : " (ready, Q)") +
    " — " + u.abilityText + "</p>" +
    "<p class='blurb'>" + u.blurb + "</p>";
}

function previewCard(attacker, defender) {
  const p = previewAttack(attacker, defender, state.units);
  return "<h3>⚔ " + attacker.name + " → " + defender.name + "</h3>" +
    "<div class='preview-big'><span>" + p.hit + "% to hit</span>" +
    "<span>" + p.damage + " damage" + (p.lethal ? " — LETHAL" : "") + "</span></div>" +
    (p.reasons.length ? "<p class='reasons'>" + p.reasons.join(" · ") + "</p>" : "") +
    "<p class='reasons'>" + defender.name + " HP " + defender.hp + "/" + defender.maxHp +
    (p.counter ? " · counterattack " + p.counter + " if she survives" : " · no counterattack") +
    "</p><p class='hint'>Click the enemy to strike. Esc cancels.</p>";
}

function refreshPanels() {
  el("round").textContent = "Round " + state.round + " / " + MAX_ROUND;
  el("forces").textContent =
    "Lantern Guard " + alive("player").length + "  vs  Toll-band " + alive("enemy").length;
  el("turn-order").innerHTML = state.order.map((u) => {
    const cls = ["chip", u.side, u === state.active ? "active" : "",
      u.acted ? "acted" : "", u.hp <= 0 ? "dead" : ""].join(" ");
    return "<span class='" + cls + "' title='" + u.name + " the " + u.label + "'>" +
      u.glyph + " " + u.name.split(" ").pop() + "</span>";
  }).join("");
  const hovered = state.hover ? unitAt(state.hover.x, state.hover.y) : null;
  if (state.phase === "player" && hovered && hovered.side === "enemy" &&
      state.active && inWeaponRange(state.active, hovered)) {
    el("card").innerHTML = previewCard(state.active, hovered);
  } else {
    el("card").innerHTML = unitCard(hovered || state.inspected || state.active);
  }
  el("phase").textContent = state.winner ? "Battle over"
    : state.phase === "player"
      ? state.active.name + "'s turn — blue: move · red: strike range"
      : state.active.name + " (enemy) is acting…";
  el("log").innerHTML = state.log.slice(-7).map((l) => "<div>" + l + "</div>").join("");
  const unit = state.active;
  el("ability-btn").textContent = unit && unit.side === "player"
    ? "★ " + unit.ability + (unit.cooldown > 0 ? " (" + unit.cooldown + ")" : "") + " [Q]"
    : "★ Ability [Q]";
  el("ability-btn").disabled = !(state.phase === "player" && unit && unit.cooldown === 0);
  el("wait-btn").disabled = state.phase !== "player";
}

attachInput(canvas, {
  onTile,
  onHover(tile) {
    state.hover = tile;
    state.cursor = tile;
    refreshPanels();
  },
  onCursor(dx, dy) {
    state.cursor = {
      x: Math.max(0, Math.min(COLS - 1, state.cursor.x + dx)),
      y: Math.max(0, Math.min(ROWS - 1, state.cursor.y + dy)),
    };
    state.hover = state.cursor;
    refreshPanels();
  },
  onConfirm() { onTile(state.cursor); },
  onCancel() {
    if (state.mode !== "move" && state.phase === "player") {
      state.mode = "move";
      showMoveOverlay(state.active);
      refreshPanels();
    }
  },
  onAbility,
  onWait,
  onRestart: startBattle,
  onInspectNext() {
    const list = state.units.filter((u) => u.hp > 0);
    const i = list.indexOf(state.inspected);
    state.inspected = list[(i + 1) % list.length];
    state.cursor = { x: state.inspected.x, y: state.inspected.y };
    refreshPanels();
  },
});
el("ability-btn").addEventListener("click", onAbility);
el("wait-btn").addEventListener("click", onWait);
el("restart-btn").addEventListener("click", startBattle);

canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;
startBattle();
(function frame(now) {
  drawBoard(ctx, state, now || performance.now());
  requestAnimationFrame(frame);
})();
