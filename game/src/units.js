// units.js — unit classes, silhouettes and the two warbands of Emberfall.
export const CLASSES = {
  knight: {
    label: "Knight", glyph: "K", hp: 34, atk: 11, def: 5, mov: 4, spd: 5,
    rangeMin: 1, rangeMax: 1, weapon: "Oathblade",
    ability: "Shieldwall", abilityCd: 3,
    abilityText: "Guard: you and adjacent allies take half damage until your next turn.",
    blurb: "A wall that walks. Holds the bridge so others can shoot over it.",
  },
  archer: {
    label: "Archer", glyph: "A", hp: 22, atk: 10, def: 2, mov: 5, spd: 8,
    rangeMin: 2, rangeMax: 3, weapon: "Longbow",
    ability: "Arrow Volley", abilityCd: 3,
    abilityText: "Rain arrows on a 3x3 area at range 2-4 for 70% damage.",
    blurb: "Deadly at three paces, helpless up close. Keep the river between you.",
  },
  pyromancer: {
    label: "Pyromancer", glyph: "P", hp: 20, atk: 12, def: 1, mov: 4, spd: 6,
    rangeMin: 1, rangeMax: 2, weapon: "Ember staff",
    ability: "Ember Nova", abilityCd: 3,
    abilityText: "Blast a target and everything beside it; survivors burn.",
    blurb: "Fire does not care about shields. It cares about spacing.",
  },
  cleric: {
    label: "Cleric", glyph: "C", hp: 24, atk: 7, def: 3, mov: 5, spd: 7,
    rangeMin: 1, rangeMax: 2, weapon: "Lantern mace",
    ability: "Mend", abilityCd: 2,
    abilityText: "Restore 12 HP to an ally within 3 tiles.",
    blurb: "Carries the bridge lantern. Where she stands, nobody falls quietly.",
  },
  scout: {
    label: "Scout", glyph: "S", hp: 24, atk: 9, def: 2, mov: 7, spd: 10,
    rangeMin: 1, rangeMax: 1, weapon: "Twin daggers",
    ability: "Shadowstep", abilityCd: 3,
    abilityText: "Slip up to 4 tiles, then strike: +6 damage from behind an ally's foe.",
    blurb: "First to move, first to bleed. Flanking is her whole religion.",
  },
  brute: {
    label: "Brute", glyph: "B", hp: 38, atk: 12, def: 4, mov: 4, spd: 4,
    rangeMin: 1, rangeMax: 1, weapon: "Tree-trunk club",
    ability: "Cleave", abilityCd: 3,
    abilityText: "Hit every adjacent foe at once.",
    blurb: "Slow, enormous, and very sure the bridge is his.",
  },
  skirmisher: {
    label: "Skirmisher", glyph: "s", hp: 22, atk: 9, def: 2, mov: 6, spd: 9,
    rangeMin: 1, rangeMax: 1, weapon: "Hooked spear",
    ability: "Hamstring", abilityCd: 3,
    abilityText: "A cut that halves the target's movement next turn.",
    blurb: "Runs the bridge planks like he owns the toll.",
  },
  hexer: {
    label: "Hexer", glyph: "H", hp: 20, atk: 11, def: 1, mov: 4, spd: 6,
    rangeMin: 2, rangeMax: 3, weapon: "Grave hex",
    ability: "Wither", abilityCd: 3,
    abilityText: "Curse a foe: -30% accuracy until cleansed by a new round.",
    blurb: "Whispers names backwards. Arrows forget where they were going.",
  },
  warlord: {
    label: "Warlord", glyph: "W", hp: 46, atk: 14, def: 6, mov: 4, spd: 7,
    rangeMin: 1, rangeMax: 1, weapon: "Cinder axe",
    ability: "War Cry", abilityCd: 4,
    abilityText: "Rally: nearby allies gain +3 attack this round.",
    blurb: "Varg the Toll-Taker. Break his warband and the road is free.",
  },
};

let nextId = 1;
export function makeUnit(cls, name, side, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, name, side, x, y,
    label: c.label, glyph: c.glyph, weapon: c.weapon,
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def,
    mov: c.mov, baseMov: c.mov, spd: c.spd,
    rangeMin: c.rangeMin, rangeMax: c.rangeMax,
    ability: c.ability, abilityCd: c.abilityCd, abilityText: c.abilityText,
    blurb: c.blurb, cooldown: 0, acted: false, moved: false,
    guarding: false, burning: 0, cursed: false, rallied: 0, initiative: 0,
  };
}

// The Lantern Guard (player) west of the river, Varg's toll-band east of it.
export function buildWarbands() {
  nextId = 1;
  return [
    makeUnit("scout", "Wren", "player", 3, 5),
    makeUnit("archer", "Sella", "player", 2, 3),
    makeUnit("cleric", "Mother Ivo", "player", 1, 4),
    makeUnit("knight", "Ser Bram", "player", 3, 4),
    makeUnit("pyromancer", "Tamsin", "player", 2, 6),
    makeUnit("skirmisher", "Pell", "enemy", 7, 4),
    makeUnit("brute", "Hogg", "enemy", 8, 3),
    makeUnit("hexer", "Mother Sable", "enemy", 9, 2),
    makeUnit("skirmisher", "Rook", "enemy", 8, 6),
    makeUnit("brute", "Marn", "enemy", 9, 5),
    makeUnit("warlord", "Varg", "enemy", 10, 4),
  ];
}
