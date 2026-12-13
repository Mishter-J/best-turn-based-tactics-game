// ai.js — Varg's toll-band: score every reachable tile, then strike.
import { reachableTiles, pathTo, manhattan, terrainAt, key } from "./board.js";
import { previewAttack, inWeaponRange } from "./combat.js";

// A tile is good if it lets the unit hit hard, keeps cover, and does not
// leave it surrounded. The AI plans the whole activation before moving.
export function planActivation(state, unit) {
  const foes = state.units.filter((u) => u.hp > 0 && u.side !== unit.side);
  const { stops, prev } = reachableTiles(unit, state.units);
  let best = null;
  for (const k of stops.keys()) {
    const [x, y] = k.split(",").map(Number);
    const ghost = { ...unit, x, y };
    const tile = terrainAt(x, y);
    let score = tile.cover * 0.12 + tile.aim * 0.1;
    let target = null;
    for (const foe of foes) {
      if (inWeaponRange(ghost, foe)) {
        const p = previewAttack(ghost, foe, state.units);
        let value = p.damage * (p.hit / 100) - p.counter * 0.4;
        if (p.lethal) value += 30;
        if (foe.cls === "cleric") value += 6;
        if (foe.cls === "archer" || foe.cls === "pyromancer") value += 3;
        if (!target || value > target.value) target = { foe, value, preview: p };
      }
    }
    if (target) score += 40 + target.value;
    const nearest = Math.min(...foes.map((f) => manhattan(ghost, f)));
    score -= nearest * 1.6;
    const surrounded = foes.filter((f) => manhattan(ghost, f) === 1).length;
    if (unit.rangeMin > 1) score -= surrounded * 14;
    if (unit.hp <= unit.maxHp * 0.3 && tile.cover) score += 8;
    if (!best || score > best.score) {
      best = { x, y, score, target: target ? target.foe : null, path: pathTo(prev, unit, x, y) };
    }
  }
  return best;
}

// Decide whether this activation spends its ability instead of a plain hit.
export function chooseAbility(state, unit, plan) {
  if (unit.cooldown > 0 || !plan.target) return null;
  const foes = state.units.filter((u) => u.hp > 0 && u.side !== unit.side);
  if (unit.cls === "brute") {
    const adjacent = foes.filter((f) => manhattan(f, { x: plan.x, y: plan.y }) === 1);
    if (adjacent.length >= 2) return { kind: "ability", target: plan.target };
  }
  if (unit.cls === "hexer" && !plan.target.cursed && plan.target.rangeMax > 1) {
    return { kind: "ability", target: plan.target };
  }
  if (unit.cls === "skirmisher" && plan.target.mov > 4) {
    return { kind: "ability", target: plan.target };
  }
  if (unit.cls === "warlord") {
    const near = state.units.filter((u) =>
      u.hp > 0 && u.side === unit.side && manhattan(u, unit) <= 2).length;
    if (near >= 3) return { kind: "ability", target: unit };
  }
  return null;
}

export function describePlan(unit, plan) {
  if (!plan) return unit.name + " waits.";
  if (plan.target) return unit.name + " advances on " + plan.target.name + ".";
  return unit.name + " moves to " + key(plan.x, plan.y) + ", hunting the Lantern Guard.";
}
