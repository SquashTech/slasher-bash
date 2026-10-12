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

- **Only character inventories fight.** Everything a character carries counts in the
  auto-battle. The Pack stays out of battle.
- **Weight, not slots or classes.** Every item has a weight cost. Every character has a Carry
  maximum, a stat alongside health and damage, so a strong carrier and a light one differ by how
  much they can hold, not by which items they may touch. (Replaces the Light/Heavy split.)
- **Carry grows inside a film**, like a resource, and so does the Pack's limit.
- **Party Pack (trial, ship it to see how it feels).** One shared Pack with its own weight limit.
  Any character can send to it or retrieve from it at any time. Sending is free,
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
| Item weights | 1 (knife, flashlight, snack) to 4 (axe, chainsaw) | Small integers read at a glance |
| Starting Carry | Final Girl 5, a strong friend 8, a light friend 4 | A strong carrier fits an axe plus kit |
| Pack limit | 6 | About three ordinary items |
| Tag cap | the focused character's 4 nearest objects | Proposed clutter rule |

## Open questions

- **Is there still a slot cap on top of weight?** An earlier idea was a flat 4 items. Weight alone
  lets a high-Carry friend hold eight 1-weight trinkets, and every item fights. A cap of 4 keeps
  the auto-battle readable. Recommend keeping both: 4 slots, and weight decides what fits.
- **How does Carry grow in a film?** Candidates: found gear (a backpack, a tool belt), an act
  break, or a choice that trades another stat. Found gear fits "everything costs Time".
- **What happens when Carry drops** (a status, a wound)? Overweight characters need a defined
  consequence: slowed walking costs more Time, or they must drop something.
- Showing weight: a fill bar under the inventory is a pool the player can see change, which is
  the Titanpact mana exception to "a bare number never gets a screen".
