# The Prep phase

How the player spends Time between the killer's attacks. Sketches:
https://claude.ai/artifact/CAgvg3ZSqcndcZYEjiUEDq (boards 4 and 4b).

## Decided

2026-10-12, per user direction:

- **Time is the tape's runtime.** The counter counts down to the credits. A scrub bar shows act
  breaks and the marks where he attacks.
- **Every action is tapped on the map.** Each object shows its Time cost in a tag above it. There
  is no action menu.
- **Every Time-costing action gets a preview** before it is committed. The preview shows the
  Time before and after, and Confirm / Cancel. The player never spends Time by accident.
- **Bottom tray:** a cast strip (Final Girl plus recruited friends, each with health). Tapping a
  character focuses them, and the tray shows that character's items and skills.
- **Searching is a gamble.** Drawers, chests and fridges hide their contents until searched.
  Some archetypes can reduce the variance.
- **Never too many tags on the board.** Clutter is a bug.

2026-12-16, per user direction (after playing the first prototype):

- **Every action is a real choice.** The prototype's Prep was "click whatever's there". Three
  levers fix it:
  - **Time is tight.** The stretch before an attack buys roughly half of what's on offer.
  - **Choices exclude each other.** A full hand, choose-one rewards (Slay the Spire's card pick),
    and options that leave.
  - **The next attack is telegraphed** (Into the Breach). The player sees what he brings ("he's
    got the chainsaw") so a choice has something to answer.
- **The location shifts through a film.** Each act is a new scene, and horror tropes change
  what's on offer: a friend wanders off to check a noise if not recruited in time, the power
  cuts out, he takes the machete from the shed. Hoarding Time is punished.
- **Something about to leave gets a quiet mark** (a flickering rim), not a worded chip. The
  line of copy comes when it actually goes.

### Items and skills

2026-12-16, per user direction. Replaces weight, Carry, the 4-item cap and the Party Pack
(decided 2026-10-12).

- **Every character holds two items.** No weight, no Carry stat.
- **Items enhance the character's attack**: damage, attack speed, on-hit effects (burn, stun,
  blind). Found on the map, swappable, lost when the carrier falls.
- **Skills belong to a character for the whole film** and can touch anything, the Time economy
  included: cheaper searches, cheaper recruiting, he goes for this one first, a heal at dawn.
  Skills are the only thing that bends Time, which keeps them a different kind of reward.
- **No Pack.** The decision lives in the full hand: a third item means drop one or walk past.
- **Handing an item to a friend** stays, so the question is "who carries this", not "keep it for
  later". Its cost waits on how the location is presented (below).
- **Only the cast fights.** Everything a character carries and knows counts in the battle.

## Placeholder values (flagged, not decided)

| Value | Placeholder | Why |
|---|---|---|
| Hand to a friend | free | Cheap enough that the hand is about who, not when |
| Item slots | 2 per character | Per user direction; listed so it can be tuned |
| Skills on recruit | 1 per friend | Proposed starting point |

## Open questions

- **How is a location shown?** Grid, a scene with hotspots, or a node map per act. Comparison:
  https://claude.ai/artifact/9cfHwFpS25e2BBZikduSTo. The answer decides whether moving costs
  Time (decided 2026-10-12 for the grid) and whether handing needs friends to stand together.
- **Where do skills come from?** Proposal: each friend arrives with one, and choices in a film
  offer one of two.
- **How many skills can a character hold?** Unbounded skills drift toward the stacking a cap on
  items avoids.
