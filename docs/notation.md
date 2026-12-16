# Reading items and characters

Proposed 2026-12-16, not decided. Per user direction: items need one clean notation with
distinct keywords and visible numbers, and the cast needs roles you can read at a glance
(who hits hardest, who lasts longest, who supports). The comparison canvas holds the display
options: https://claude.ai/artifact/4XkaXsUzyHcrnJCfdRFJaG

## Rules for the notation
- **Three stats, always the same words and colours.** Health (green), Hit (red, what one swing
  takes off him), Swing (white, seconds between swings, matching the timer fill).
- **One keyword, one meaning, one number.** Burn 2 always means the same thing, whatever
  carries it. No keyword needs two numbers.
- **The trigger comes first, as a label**, as Super Auto Pets does it: none (always), OPENING,
  ON HIT, CLOSE CALL, USE.
- **A colour per family**: defence blue (Guard, Loud, Alert), fire orange (Burn), light yellow,
  control violet (Stagger, Blind), healing green, Time teal.
- **Show the consequence on the holder.** Whenever an item would move (take, hand, swap), show
  that character's stats before and after: "Hit 1 → 2, Swing 1.2s → 1.0s". Speed items stay a
  percentage on the item, because the seconds they save depend on who holds them.
- **Tap a keyword for its one-line definition.** The glossary on the canvas is the full list.

## What the engine would change
- **Burn takes one number**: he takes N, then 1 less each second (Slay the Spire's poison).
  Today it is an amount and a duration.
- **Stun becomes Stagger N**, shown in seconds. Same behaviour.
- **Light sleeper becomes Alert**: the first swing comes right away. Today it is 60% sooner.

## Roles
Each friend is a horror archetype, and the archetype is the role:

| Character | Archetype | Role | Today |
|---|---|---|---|
| Nadia | Final girl | Lead | Middling at everything. If she falls the film ends |
| Rex | Jock | Heavy | Most health and the hardest hit, slowest swing, Loud |
| Penny | Snoop | Quick | Fastest swing, least health, better searches |
| Moss | Counselor | Support | Heals everyone 2 when he shows up |

## Open questions
- **Rex wins both "most health" and "hardest hit".** Fine for a big jock, but then nobody else
  is the damage dealer. Either the spread widens (a Heavy who hits hard but is fragile, and a
  separate Tank), or damage comes from items and the cast differ in body and skill.
- **Fast hands already favour ON HIT items.** Penny swings 2.5 times for every Rex swing, so
  a lighter on Penny burns 2.5 times as often. Showing "fires every 1.2s" on the holder would
  make that the reason to hand it to her. This is how roles can come from timer maths instead
  of tags.
- **With no free healing, Support is the only steady healing.** Moss heals 2 a fight. Should
  Support get a heal that targets the most hurt friend, so he is worth protecting?
- **The "items enhance the attack" invariant is already loose.** Armor, light and heal items
  act on the holder's defence or the whole cast. Proposal: "Items act on whoever holds them.
  Light is the one item that helps everyone."
