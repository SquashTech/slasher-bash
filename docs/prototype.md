# First playable prototype

Built 2026-12-15, per user direction: placeholder atmosphere, a main menu, and a roguelike loop
where Time buys items and friends to survive the killer's auto-battles.

Playing it led to the 2026-12-16 decisions in `prep-phase.md` and `battle.md` (two items plus
skills, timer battles, shifting locations, real choices). This build predates them.

## The loop
1. **Menu**: a rainy storefront, Reel Time Video in neon. "Walk in".
2. **Shelf**: Camp Bloodlake is the only tape you can rent. The other covers are checked out.
3. **Tape insert**: static and a PLAY OSD, then the film starts.
4. **Prep** (Camp Bloodlake, 6x9 map): tap objects or tiles. Every action previews its path and
   Time, then Confirm. The 4 nearest live objects show cost tags. Searches roll from the
   container's loot table; Penny draws twice and keeps the better. Recruit Penny, Moss and Rex
   by walking to them. The tray shows the cast, the focused character's 4 slots and a weight
   meter against Carry, and the Pack. "Wait" skips to the next attack.
5. **Attack**: when the counter reaches a red mark, the Groundskeeper attacks. Each round the
   cast hits him in order, then he slashes whoever has the least health. Items fire on hooks
   (battle start, carried, low health). Speed 1x/2x/4x and Skip.
6. Attacks 1 and 2 end when he's driven off. The third, at 0:00, is to the death. Win → rolling
   credits. Nadia falls → THE END, "Be kind, rewind".

## Placeholder values (flagged, not decided)

| Value | Placeholder | Note |
|---|---|---|
| Runtime | 1:00 | Attacks at 0:40, 0:20 and 0:00 |
| Search / take / recruit | 0:03 / 0:01 / 0:04 | Walk, retrieve, use as in prep-phase.md |
| Killer | 12 HP, 3 dmg → 18, 4 → 28, 5 (finale) | Escalates by attack, no kit yet |
| Nadia / Rex / Penny / Moss | HP 10/12/7/8, hit 2/3/1/2, Carry 5/8/4/5 | Starting Carry follows prep-phase.md |
| Targeting | Lowest current HP | Deterministic so a fight reads |
| Round cap | 20 | He leaves; in the finale, the sun comes up and you win |
| Carry growth | Backpack +3 Carry, duffel bag +3 Pack, found in crates | One answer to the open question in prep-phase.md |

Random pilots win about a quarter of films. That says nothing about balance, only that every run
reaches the credits or a loss.

## Not in yet
- Dragging characters (tapping a tile previews a walk instead).
- Overweight consequences, act breaks, more than one film, meta progression.
- Item icons for the machete, fire axe, first aid kit, letterman jacket, backpack and duffel
  (two-letter stand-ins).
- Friends' own kits. Friends start empty-handed.

## Open questions this raised
- **Healing between attacks.** HP carries over and only the snack bar and first aid kit heal. Is
  that the pressure we want, or does an act break restore some?
- **Who he targets.** Lowest HP makes Penny a liability. Would a visible "he's watching X" mark
  before the attack make protecting someone a Prep decision?
- **Containers run dry.** Five containers and one loose item cover the whole film. Restocking
  at act breaks, or more map per act?
