# Titanpact — what I built before this, and what it taught me

Reference for designing Slasher Bash. Titanpact's full repo is at
`C:\Users\Bryan\Desktop\Titanpact`. Its `CLAUDE.md` is the design constitution and `docs/` has
~50 design modules. Read them when a question here needs the detail.

## The game
A roguelike tactical RPG: fully piloted **doubles (2v2) combat** inspired by Pokémon VGC and
Guildrun, ~45-minute runs (draft → escalating fights → rewards), portrait-mode mobile.
Built 2026-08-15 → 2026-10 (~1,180 commits, solo, with Claude Code).

- 15 types and a type chart, 84 authored heroes (42 base), each with an innate passive,
  per-hero growth grades, a level-up move schedule, three Evolution paths and a signature move.
- Exact damage formula (`BasePower × off/def ratio × STAB × type × variance × crit`), mana as the
  main balance lever, priority brackets, switching with a lock-in rule, field effects, statuses.
- Run layer: branching Slay the Spire-style map, four acts plus a finale, Guardians, recruitment
  by contract, gear, Banners (team relics), events, Locations, a Guild Hall shop.
- Meta: a deck/collection, stars as currency, Cycles (the difficulty ladder), and two extra modes
  (the Trials, the Gauntlet).
- **North star:** every hero is viable under *some* build. No trap picks.

## Stack and tooling
- **Pure TypeScript engine** (`src/engine`) with no DOM. **React 19 + Vite** view (`src/view`),
  hosted on GitHub Pages (SquashTech/titanpact).
- Tests are a plain node runner over compiled `dist/` (`npm test`). Typechecked separately for
  the engine and the view.
- A **headless batch simulator** (`scripts/sim`) with scripted pilots, used to find mechanical
  faults and as a directional balance signal.
- Art from **PixelLab** (48px hero sprites, pose frames, props, backdrops). Audio is procedural
  Web Audio for effects, plus FLAC music keyed to Locations.
- Screenshots of deep screens came from a throwaway Vite entry mounting one screen from a
  synthetic state, driven by headless Edge over CDP.

## Architecture that worked — reuse it
1. **Engine → ordered event stream → view.** The engine resolves a turn into discrete events,
   and the view subscribes and animates them. Game feel (hitstop, shake, floating numbers,
   sound) could be tuned forever without touching the rules. Two prototypes proved this before
   the real engine was built.
2. **All content is pure data** over a shared engine vocabulary: effect primitives, trigger
   hooks, statuses as content, targeting, conditions. Heroes, moves, items and relics use the
   same hook-and-condition system, with no bespoke per-content code.
3. **Prototype first, then port the behaviour, not the structure.** Two single-file React
   prototypes (mechanics, then feel) were the reference implementation.
4. **A CLAUDE.md "constitution"** of locked invariants with their reasons, plus a `docs/` module
   per system. Every overhaul got its own doc with phases, what each phase measured, and a
   section listing which invariants it reverses.
5. **Tests that pin design rules**, not just code: stat budgets, three heroes a type, every
   Evolution path paying exactly what the rule says.

## Design principles I settled on
- **Legibility over hidden math.** A number the player can't perceive in play doesn't earn a
  screen: "a bare number never gets a screen, and a screen never buys a bare number." Mana was
  the named exception, because a pool visibly changes what you can cast.
- **Budgets make content comparable**: every hero's stats sum to the same total, growth grades
  sum to the same budget, and item rarity is a point budget spent exactly.
- **Verbs over numbers.** Classes, innates and Evolutions grant a move or a passive, never a
  stat line.
- **Count decisions, not screens**, and cut run length for fun-per-minute (three fights an act,
  five move offers a hero, one post-fight screen).
- **Difficulty yardstick:** base game ≈ Pokémon Emerald played as an adult. Step one up ≈ a
  Nuzlocke, and the top rung ≈ a difficulty rom hack.
- **Balance by playing.** Sims find bugs. Win rates are only a hint.

## What got reversed, and why (the expensive lessons)
Titanpact churned hard. CLAUDE.md now carries fourteen stacked "overhaul" banners and blew far
past its own 200-line target. Most reversals came from playtesting:
- **Stat investment currencies** (Gems) were deleted, because free reallocation was admin, not
  strategy. Later they came back as a pip-plus-stat hybrid. Lesson: decide what a currency is
  *for* before building it.
- **Move progression** went from a Scroll ladder with prices and a purse to a plain per-hero
  level schedule. The simpler model won.
- **Relic pool → three fixed Banners.** A big random pool collapsed into "bigger number" or
  "unanswerable team-wide passive."
- **Equipment bag/swap UI → gear absorbed on receipt**, never unequipped. Finicky inventory was
  the top playtest complaint.
- **Bring-6-pick-4 → whole roster fields every fight.** Against a scouted AI the pick was a
  lookup table with a hidden answer key.
- **Five acts → four**, a scripted tutorial → an ordinary first run with one-time tips, and map
  labels removed then restored.
- **Late game was too easy** in the first full run: player stats reached parity with the bosses.
  Enemies need kits and gear that scale, not just levels.

**For Slasher Bash:** keep the constitution lean from day one, playtest a full loop early, and
expect the first progression system to be wrong.

## Process pitfalls on my setup
- Several Claude sessions in one working tree will sweep each other's staged changes into their
  commits. Stage your own paths at commit time only.
- iOS WebKit sizes an absolutely positioned `<svg>`/`<img>` differently from Chrome. Always give
  it an explicit width and height.
- A 40k-line `styles.css` made blind `sed` edits dangerous. Edit CSS by selector.
