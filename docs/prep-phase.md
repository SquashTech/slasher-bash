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
  character focuses them, and the tray shows that character's Hands.
- **Party Pack (trial, ship it to see how it feels).** One shared Pack for the whole party.
  Any character can send an item to the Pack or retrieve one at any time. Sending is free.
  Retrieving costs Time.
- **Searching is a gamble.** Drawers, chests and fridges hide their contents until searched.
  Some archetypes can reduce the variance.
- **Never too many tags on the board.** Clutter is a bug.

## Placeholder values (flagged, not decided)

| Value | Placeholder | Why |
|---|---|---|
| Walk | 0:01 per tile | Simplest unit on the counter |
| Retrieve from Pack | 0:01 | Smallest cost that still makes it a decision |
| Hands per character | 2 | Fight with one, hold a tool in the other |
| Pack slots | 4 | Fits one row on the tray at 390px |
| Tag cap | the focused character's 4 nearest objects | Proposed clutter rule |

## Open questions

- Does the Pack exist during an attack? If only Hands fight, the Pack never enters the
  auto-battle, and Hands loadout is what prep is building toward.
- Is a Pack consumable (the snack bar) used straight from the Pack, or retrieved first?
- Hands to Pack is free and Pack to Hands costs Time, so swapping a weapon costs one retrieve.
  Is that the intended price of a swap?
- Handing an item directly to an adjacent friend: free, the retrieve cost, or not allowed?
