# The Prep phase

How the player spends Time between the killer's attacks. Sketches:
https://claude.ai/artifact/CAgvg3ZSqcndcZYEjiUEDq (boards 4 and 4b).

## Decided

2026-10-12, per user direction:

- **Time is the tape's runtime.** The counter counts down to the credits. A scrub bar shows act
  breaks and the marks where he attacks.
- **Every action is tapped on the map.** Each object shows its Time cost in a tag above it. There
  is no action menu.
- **Moving costs Time.** Dragging a character and walking to an object both cost Time, so a
  tag's cost depends on who is focused and how far away they are.
- **Every Time-costing action gets a preview** before it is committed. That includes drags. The
  preview shows the path, the end position, the Time before and after, and Confirm / Cancel. The
  player never spends Time by accident.
- **Bottom tray:** a cast strip (Final Girl plus recruited friends, each with health). Tapping a
  character focuses them, and the tray shows that character's inventory.
- **Searching is a gamble.** Drawers, chests and fridges hide their contents until searched.
  Some archetypes can reduce the variance.
- **Never too many tags on the board.** Clutter is a bug.

### Inventory and the Pack

- **Each character carries 4 items, and all 4 count in the auto-battle.** Only character
  inventories fight. The Pack stays out of battle.
- **Weight:** items are Light or Heavy. Characters who specialise in carrying can hold Heavy
  items; the others carry Light items and have advantages elsewhere. Carrying is a character
  trait alongside health, damage and the rest. A carrier gets a quiet glyph on their portrait.
- **Party Pack (trial, ship it to see how it feels).** One shared Pack, not unlimited, possibly
  upgradeable. Any character can send to it or retrieve from it at any time. Sending is free,
  retrieving costs Time. Using an item from the Pack (eating the snack bar) also costs Time.
- **Swapping costs one retrieve.** Inventory to Pack is free and Pack to inventory costs Time.
  That is the intended price of a swap.
- **Handing an item to an adjacent friend** is allowed. Watch for fiddliness in play.

## Placeholder values (flagged, not decided)

| Value | Placeholder | Why |
|---|---|---|
| Walk | 0:01 per tile | Simplest unit on the counter |
| Retrieve or use from the Pack | 0:01 | Smallest cost that still makes it a decision |
| Hand to an adjacent friend | free | Cheaper than the Pack, so it is worth standing together |
| Pack slots | 4 | Fits one row on the tray at 390px |
| Tag cap | the focused character's 4 nearest objects | Proposed clutter rule |

## Open questions

- **Can a Light carrier hold a Heavy item at all?** Strict reading: no. That makes handing off
  matter (Nadia finds the axe, passes it to Rex), but a solo Final Girl run turns every Heavy
  find into dead loot. Alternative: anyone can carry Heavy, but it takes 2 of the 4 slots unless
  you specialise (Diablo's strength requirement vs. Resident Evil 4's attaché case).
- How does the Pack upgrade: inside a film (find a bigger bag), or across films in the story
  layer (a gift from a customer)?
