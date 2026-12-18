[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hannanfen4157/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hannanfen4157/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Emberfall Accord

A campaign card duel for the desktop browser. Build a deck across four suits —
**Ember ▲** (burn and burst), **Tide ≈** (draw and flow), **Thorn ✦** (ward and
growth) and **Star ★** (fate and echoes) — and climb the Accord ladder: five
rival duelists, each with a readable personality and a telegraphed next move
you can counter. Health carries between duels, so every victory asks a real
question: draft a stronger card, take a relic, or rest and heal?

## How to play

- Each turn you gain **3 Energy** and draw up to a hand of 5. Cards cost 0–3;
  click a card or press `1`–`9`, end the turn with `Enter`.
- Your rival's **intent** is always shown. **Ward** absorbs damage, **Burn**
  ticks each turn, **Frostbite** cuts attacks by 25%, **Exposed** raises them
  by 50%, **Thorns** punish every hit, **Might** empowers every attack.
- 29 original cards combine in many ways: echo your last attack, chain draw
  into energy, stack burn behind ward, or gamble on a 3-cost finisher.
- After each victory, draft 1 of 3–4 cards, a passive relic (8 in the pool),
  or rest at the ember shrine. Score rewards fast wins and leftover health;
  the best score is kept in `localStorage`.
- Seeded runs: type a seed on the title screen to replay the exact campaign.
  `H` shows the rules, `M` mutes the synthesized WebAudio score and effects.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

No build step and no network: `game/index.html` plus its ES modules, CSS and
inline SVG art play offline in any desktop browser. Hand-in program:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` via `buildDossier` from `vendor/makefun-game.ts` (unchanged
kit library). Screenshots are deterministic renders of seeded demo states
(`?shot=title|battle|draft|victory&seed=20261218`, see `shots.json`).

## Layout

- `main.ts` — hand-in program (copies game + screenshots, writes dossier)
- `serve.ts` — tiny static server for local play
- `game/index.html`, `game/style.css` — page shell and the lamplit table theme
- `game/src/cards.js` — 29 cards, 8 relics, 5 rivals as data
- `game/src/engine.js` — pure rules: turns, statuses, intents, drafts, scoring
- `game/src/render.js` — DOM cards, SVG suit art, every screen
- `game/src/main.js` — input, screen routing, sound triggers, best score
- `game/src/audio.js` — synthesized WebAudio effects and ambient pad
- `game/src/rng.js` — seeded mulberry32 RNG (reproducible runs)
- `game/src/shots.js` — deterministic screenshot demo states
- `screenshots/` — title, mid-duel, spoils draft, campaign victory
- `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed; see `LICENSE`.
