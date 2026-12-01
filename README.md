# LUMEN DRIFT

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/lunar-dotcom/arcade-game-20261201/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/lunar-dotcom/arcade-game-20261201/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).

**LUMEN DRIFT** — pilot a lantern-wisp through a dark arena. Harvest light
motes, outrun the shadow creatures, and survive the waves. Every 5th wave
the **Gloom Herald** arrives.

## How to play

- **WASD / Arrow keys** — drift your lantern
- **Mouse** — aim
- **Hold click / Space** — fire light bolts
- **B or right-click** — bomb (clears the screen)
- **P** — pause · **M** — mute · **R** — instant restart

## The rules, in ten seconds

Kill shadows, harvest their light. Chain kills to raise the **combo
multiplier** (up to x8). **Graze** enemy bullets — skim past them without
being hit — to fill **FOCUS**; a full meter triggers **OVERDRIVE**, doubling
your score. Motes harvested close to danger pay a **BRAVE** bonus. Losing a
life resets your combo, so greed is the real boss.

## The creatures

| Creature | Behaviour |
|---|---|
| Gnasher | Slow chaser, hunts in packs |
| Darter | Flashes, then lunges straight at you |
| Weaver | Sine-weaves in and spits slow orbs |
| Splitter | Breaks into three Shards when killed |
| Orbiter | Circles you at range |
| Gloom Herald | Boss every 5th wave — radial bullet rings, summons Gnashers |

## Power-ups

**SPREAD** (3-way shot) · **RAPID** (faster fire) · **SHIELD** (blocks one
hit) · **MAGNET** (pulls motes in) · **+BOMB** · **+1 LIFE** (rare).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network — `game/` is plain static files. All art is drawn
in code and all sound is synthesised with WebAudio.

## Structure

- `game/index.html` — the page
- `game/css/style.css` — page chrome around the canvas
- `game/js/main.js` — game loop, state machine, collisions, scoring
- `game/js/config.js` — every tuning number in one place
- `game/js/utils.js` — math and seeded random helpers
- `game/js/input.js` — keyboard and mouse state
- `game/js/audio.js` — synthesised sound effects and bassline
- `game/js/particles.js` — particles, floating text, shake, starfield
- `game/js/player.js` — the lantern-wisp
- `game/js/enemies.js` — the six creature types and the boss
- `game/js/projectiles.js` — light bolts and shadow orbs
- `game/js/powerups.js` — motes and power-up capsules
- `game/js/waves.js` — the wave director
- `game/js/hud.js` — HUD, title, pause and game-over screens
- `main.ts` — hands the game in (copies `game/` + `screenshots/` to
  `/output`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
