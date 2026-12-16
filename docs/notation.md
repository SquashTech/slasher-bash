# Reading items and characters

Decided 2026-12-16, per user direction: keyword lines for items (option B on the canvas) and
role-first cast cards (option 3). The ask was: items need one clean notation with
distinct keywords and visible numbers, and the cast needs roles you can read at a glance
(who hits hardest, who lasts longest, who supports). The comparison canvas: https://claude.ai/artifact/4XkaXsUzyHcrnJCfdRFJaG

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

## What the engine changed
- **Burn takes one number**: he takes N, then 1 less each second (Slay the Spire's poison).
  It used to be an amount and a duration.
- **Stun reads as Stagger N**, shown in seconds. Same behaviour.
- **Light sleeper is now Alert**: the first swing comes right away. It used to be 60% sooner.
- **Nadia's skill is now Second wind**, so it no longer shares a name with her archetype.
- **Blurbs are gone.** Items and skills are only their keyword lines, and the cast's one-line
  descriptions became an archetype and a role.

## Roles
Each friend is a horror archetype with one of five roles. 2026-12-16, per user direction: Rex's
old mix of most health and hardest hit is split into Heavy and Tank.

| Role | Shape | Friends |
|---|---|---|
| Lead | Middling. If the lead falls the film ends | Nadia (Final girl) |
| Heavy | Slow swing, hardest hit, middling health | Rex (Jock), Tammy (Farm girl) |
| Tank | Most health, light hits, draws or punishes his slashes | Earl (Handyman, Loud), Bruno (Biker, hits back) |
| Quick | Fastest swing, least health. ON HIT items fire most here | Penny (Snoop), Skip (Prankster), Dee (Roller girl) |
| Support | Light hits, helps the others | Moss (Counselor), Wendy (Lifeguard), Gus (Nerd), Lou (Stoner) |

New keywords for the bigger pool: **Blast N** (he takes N at once, through his mask),
**Weaken N** (his slashes take N less for the fight), **Patch N** (the most hurt friend heals N)
and the **WHEN HURT** trigger (each time he slashes them and they stay up).

## Open questions
- **Fast hands already favour ON HIT items.** Penny swings 2.5 times for every Rex swing, so
  a lighter on Penny burns 2.5 times as often. Showing "fires every 1.2s" on the holder would
  make that the reason to hand it to her. This is how roles can come from timer maths instead
  of tags.
- **Support is the only steady healing.** Wendy patches the most hurt friend for 4 each fight
  and Moss patches the most hurt for 1 on every hit. Gus and Lou support in other ways (cheaper Prep, Weaken).
- **The "items enhance the attack" invariant is already loose.** Armor, light and heal items
  act on the holder's defence or the whole cast. Proposal: "Items act on whoever holds them.
  Light is the one item that helps everyone."
