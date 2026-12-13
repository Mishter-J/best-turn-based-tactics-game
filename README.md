# best-turn-based-tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Mishter-J/best-turn-based-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Mishter-J/best-turn-based-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics — Hold the Lantern Bridge.** A complete turn-based tactics
game in the browser: five Lantern Guard heroes (knight, archer, pyromancer,
cleric, scout) against Varg's six-strong toll-band on a 12×9 grid split by a
river and one lantern bridge. Initiative turn order, blue movement and red
strike-range overlays, damage previews that explain every hit chance
(forest cover, hill aim, flanking, curses), counterattacks, a signature
ability per class (Shieldwall, Arrow Volley, Ember Nova, Mend, Shadowstep),
terrain that changes the plan, an enemy AI that scores cover and focus-fire,
and a hard ending: break the warband before round 10 ends or night falls.
Mouse and keyboard, no build step, no network requests, seeded RNG so every
battle replays exactly.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in desktop Chrome
```

Hand the entry in (copies `game/` and `screenshots/` out and writes
`dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=j-explorer&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
