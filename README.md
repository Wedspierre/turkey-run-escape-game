# Gobble Run — The Turkey's Great Escape

An original turkey escape game for the make.fun bounty **"Make the best turkey
escape game"** (`turkey-run-game-01`). Thanksgiving is coming, and one turkey
is not going to be dinner: outrun the farmer from the farmyard, through the
barn, and across the kitchen to the forest 1,200 metres away.

## Play

Serve it locally and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static file server. The game is plain
static files under `game/` — no build step, no network request, no external
assets. All art is drawn on canvas in code; all sound is synthesised with
WebAudio.

## How it plays

- **Run:** the turkey auto-runs to the right; the world scrolls past.
- **Jump** (`Space` / `↑` / `W` / click) over the oven and the fence.
- **Slide** (`↓` / `S`) under the flying carving knife.
- **Hide** (`H` near a haystack, or click the left edge) to shake the farmer
  off — he runs right past while you hold your breath.
- **Eat:** corn +10, pumpkin +25, golden feather +50, and 1 point per 10 m run.
- **The farmer** is always closing in. Every hazard you dodge and every bite
  of corn buys room back; every stumble lets him lunge closer. If he closes
  the gap, he catches you and costs a life.
- **Three stages:** Farmyard (0–400 m), Barn (400–800 m), Kitchen (800–1,200 m),
  each faster and denser than the last.
- **Three lives.** Reach the forest and you are free; lose all three and
  dinner is served… and it is you.
- **HUD:** score, best, distance bar with stage markers, lives, and a farmer
  proximity meter. `P` pauses, `M` mutes, `R` restarts, `Enter` starts.

## Screenshots

Four real renders of the game's own code, staged deterministically with
`?shot=title|play|hazard|end` (see `game/src/shots.js`):

1. `1-title.jpg` — the title screen: the rules, the turkey, the farmyard.
2. `2-play.jpg` — mid-run in the barn: HUD, oven, haystack, corn, fence.
3. `3-hazard.jpg` — the stumble: the turkey flashing after a hit, the farmer
   lunging in at the left edge with his pitchfork, ovens ahead.
4. `4-caught.jpg` — the end screen: CAUGHT, the dinner table, score and
   distance, restart prompt.

Regenerate them with the shot script in the repo root (`take-shots.mjs`),
which serves `game/` and screenshots it with headless Chrome.

## Structure

- `game/src/config.js` — every tuning number and colour
- `game/src/state.js` — the world: running, jumping, hazards, the farmer's
  chase, scoring, win/lose (pure logic, no DOM — Node-tested headlessly)
- `game/src/render.js` — everything drawn on canvas, plus HUD and screens
- `game/src/shots.js` — the deterministic screenshot scenes and their autopilot
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio: gobbles, pluck loop, shouts
- `game/src/random.js` — seeded random source
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — the hand-in program: copies game/ and screenshots/ to /output
  and writes dossier.json (unlink-before-write, minimal-output fallback)

## Verification

- Headless logic tests (`/tmp/turkey-test.mjs`, 7 checks): a skilled
  autopilot escapes in ~35 s with 1 life left; a hazard hit costs a life and
  grants invulnerability; the farmer catching the turkey ends the run;
  reaching 1,200 m escapes; restart resets; corn pays +10; hiding pushes the
  farmer back.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` produces dossier.json; the sealed
  grader is reproduced by staging the repo read-only and re-running — the
  dossier sha256 is byte-identical.
- `makefun check` run locally (see HANDOFF for the transcript result).
