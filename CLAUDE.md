# Slasher Bash

A roguelike set inside an 80s horror rental store. Each run is a tape. The player spends the
film's runtime (Time) on a map gathering items and friends, and the killer's attacks are
card fights on a shared timeline: the Final Girl plays her deck, friends act at their own speed.
The prototype still runs the older auto-battle.

## Run it
- `Play Slasher Bash.bat`, or `npm run dev`. Node is pinned in `.node-runtime/` (system node is
  v14): put `.node-runtime/node-v24.19.0-win-x64` first on PATH for npm scripts.
- `npm test` (engine tests plus 300 random pilots), `npm run typecheck` (engine and view).

## Layout
- `src/engine`: pure TypeScript, no DOM. `preview(state, cmd)` and `apply(state, cmd)` return
  a new state and an ordered event list. Battles resolve inside `apply`.
- `src/data`: films, cast, items, killers as tables over the engine's hook vocabulary.
- `src/view`: React. Subscribes to the events and owns all timing, animation and sound.
- `public/art`: PixelLab concept art from the first art pass (`docs/art-direction.md` lives on
  the art branch).

## Invariants
- Every Time-costing action gets a preview with Confirm / Cancel. Time never moves by accident.
- Only the Final Girl carries things, as a deck. Friends bring skills, never cards.
- Every fight action previews on the timeline before Commit. His timing is never hidden.
- Every Prep action is a real choice. If a tap has an obvious answer, the content is wrong.
- Content is data. New item behaviour extends the `Effect` / `Trigger` vocabulary.

## Docs
- `docs/prep-phase.md`: decided Prep rules, items and skills.
- `docs/battle.md`: decided fight rules: the card timeline, his health bar, finale wins, killers.
- `docs/notation.md`: keyword notation for items and skills, and cast roles.
- `docs/prototype.md`: what the first playable does, and every placeholder value it ships.
