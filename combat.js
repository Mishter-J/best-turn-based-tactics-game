// combat.js — hit previews with reasons, damage, counters and abilities.
// Every roll comes from one seeded generator so a battle replays exactly.
import { terrainAt, manhattan, hasLineOfSight } from "./board.js";

let seed = 20261213;
export function resetRng() { seed = 20261213; }
export function roll100() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return (seed / 2147483648) * 100;
}

// The preview the player reads before committing: damage, hit chance and
// every modifier that produced them, so a miss never feels arbitrary.
export function previewAttack(attacker, defender, units) {
  const dist = manhattan(attacker, defender);
  const reasons = [];
  let hit = 85;
  const aTile = terrainAt(attacker.x, attacker.y);
  const dTile = terrainAt(defender.x, defender.y);
  if (aTile.aim) { hit += aTile.aim; reasons.push("high ground +" + aTile.aim + "%"); }
  if (dTile.cover) { hit -= dTile.cover; reasons.push(dTile.name + " cover -" + dTile.cover + "%"); }
  if (attacker.cursed) { hit -= 30; reasons.push("withered -30%"); }
  if (dist > 1 && !hasLineOfSight(attacker, defender)) reasons.push("ruin wall blocks the shot");
  hit = Math.max(5, Math.min(100, hit));
  let damage = Math.max(1, attacker.atk + attacker.rallied - defender.def);
  const flanked = units.some((u) =>
    u.hp > 0 && u.side === attacker.side && u !== attacker &&
    manhattan(u, defender) === 1);
  if (flanked && dist === 1) { damage += 3; reasons.push("flanked +3 damage"); }
  if (defender.guarding) reasons.push("guarding: damage halved");
  const canCounter = defender.hp > 0 &&
    dist >= defender.rangeMin && dist <= defender.rangeMax &&
    hasLineOfSight(defender, attacker);
  return {
    hit, damage, reasons, dist, flanked,
    counter: canCounter ? Math.max(1, Math.round((defender.atk - attacker.def) * 0.6)) : 0,
    lethal: damage >= defender.hp,
  };
}

export function inWeaponRange(attacker, defender) {
  const d = manhattan(attacker, defender);
  return d >= attacker.rangeMin && d <= attacker.rangeMax &&
    hasLineOfSight(attacker, defender);
}

function applyDamage(state, target, amount, sourceName) {
  let dealt = amount;
  if (target.guarding) dealt = Math.max(1, Math.floor(dealt / 2));
  target.hp = Math.max(0, target.hp - dealt);
  state.floaters.push({
    x: target.x, y: target.y, text: "-" + dealt,
    color: target.side === "player" ? "#ff8a7a" : "#ffd76a", born: performance.now(),
  });
  if (target.hp === 0) {
    state.log.push(target.name + " (" + target.label + ") falls to " + sourceName + "!");
    state.floaters.push({
      x: target.x, y: target.y, text: "FALLEN", color: "#ffffff", born: performance.now(),
    });
  }
  return dealt;
}

// Resolve one attack. Returns log lines explaining hit, miss and counter.
export function resolveAttack(state, attacker, defender, opts = {}) {
  const p = previewAttack(attacker, defender, state.units);
  const bonus = opts.bonusDamage || 0;
  const roll = roll100();
  if (roll > p.hit) {
    const why = p.reasons.length ? " (" + p.reasons.join(", ") + ")" : "";
    state.log.push(attacker.name + "'s " + attacker.weapon + " misses " +
      defender.name + " — rolled " + Math.round(roll) + " vs " + p.hit + "%" + why + ".");
    state.floaters.push({
      x: defender.x, y: defender.y, text: "MISS", color: "#bcd3ff", born: performance.now(),
    });
  } else {
    const crit = roll100() < 10;
    const dmg = Math.round((p.damage + bonus) * (crit ? 1.5 : 1));
    const dealt = applyDamage(state, defender, dmg, attacker.name);
    state.log.push(attacker.name + " hits " + defender.name + " for " + dealt +
      (crit ? " — CRITICAL!" : "") + (p.flanked && p.dist === 1 ? " (flanked)" : "") + ".");
    if (opts.burn && defender.hp > 0) {
      defender.burning = 2;
      state.log.push(defender.name + " is burning!");
    }
  }
  if (defender.hp > 0 && p.counter > 0 && !opts.noCounter) {
    if (roll100() <= 75) {
      const dealt = applyDamage(state, attacker, p.counter, defender.name);
      state.log.push(defender.name + " counterattacks for " + dealt + ".");
    } else {
      state.log.push(defender.name + "'s counterattack misses.");
    }
  }
  return p;
}

// Area abilities share one shape: centre tile plus orthogonal neighbours.
export function blastTiles(cx, cy, radius) {
  const tiles = [];
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (Math.abs(x - cx) + Math.abs(y - cy) <= radius + (radius > 1 ? 1 : 0)) {
        tiles.push({ x, y });
      }
    }
  }
  return tiles;
}

export function resolveAbility(state, unit, target) {
  unit.cooldown = unit.abilityCd;
  const foes = state.units.filter((u) => u.hp > 0 && u.side !== unit.side);
  const allies = state.units.filter((u) => u.hp > 0 && u.side === unit.side);
  switch (unit.cls) {
    case "knight": {
      unit.guarding = true;
      for (const a of allies) if (manhattan(a, unit) === 1) a.guarding = true;
      state.log.push(unit.name + " raises Shieldwall — the line takes half damage.");
      break;
    }
    case "archer": {
      state.log.push(unit.name + " looses an Arrow Volley!");
      for (const f of foes) {
        if (Math.abs(f.x - target.x) <= 1 && Math.abs(f.y - target.y) <= 1) {
          if (roll100() <= 80) {
            const dealt = applyDamage(state, f, Math.max(1, Math.round(unit.atk * 0.7) - f.def), unit.name);
            state.log.push("  Volley hits " + f.name + " for " + dealt + ".");
          } else {
            state.log.push("  Volley misses " + f.name + " (forest cover).");
          }
        }
      }
      break;
    }
    case "pyromancer": {
      state.log.push(unit.name + " detonates Ember Nova on " + target.name + "!");
      for (const f of foes) {
        if (manhattan(f, target) <= 1) {
          const dealt = applyDamage(state, f, Math.max(1, unit.atk - f.def), unit.name);
          if (f.hp > 0) f.burning = 2;
          state.log.push("  Nova burns " + f.name + " for " + dealt + ".");
        }
      }
      break;
    }
    case "cleric": {
      const healed = Math.min(12, target.maxHp - target.hp);
      target.hp += healed;
      target.cursed = false;
      state.floaters.push({
        x: target.x, y: target.y, text: "+" + healed, color: "#8affc1", born: performance.now(),
      });
      state.log.push(unit.name + " mends " + target.name + " for " + healed + " HP.");
      break;
    }
    case "brute": {
      state.log.push(unit.name + " cleaves at everyone beside him!");
      for (const f of foes) {
        if (manhattan(f, unit) === 1) resolveAttack(state, unit, f, { noCounter: true });
      }
      break;
    }
    case "skirmisher": {
      target.mov = Math.max(2, Math.floor(target.baseMov / 2));
      resolveAttack(state, unit, target, { noCounter: true });
      state.log.push(target.name + " is hamstrung — movement halved next turn.");
      break;
    }
    case "hexer": {
      target.cursed = true;
      state.log.push(unit.name + " withers " + target.name + " (-30% accuracy).");
      resolveAttack(state, unit, target, { noCounter: true });
      break;
    }
    case "warlord": {
      for (const a of allies) if (manhattan(a, unit) <= 2) a.rallied = 3;
      state.log.push(unit.name + "'s War Cry rallies the toll-band (+3 attack)!");
      break;
    }
    default:
      state.log.push(unit.name + " uses " + unit.ability + ".");
  }
}

// Burning ticks at the start of the victim's own activation.
export function tickBurning(state, unit) {
  if (unit.burning > 0 && unit.hp > 0) {
    unit.burning -= 1;
    applyDamage(state, unit, 3, "the flames");
    state.log.push(unit.name + " burns for 3.");
  }
}
