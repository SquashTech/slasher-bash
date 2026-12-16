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

### Places and hotspots

2026-12-16, per user direction. Replaces the tile grid and its walking costs (decided
2026-10-12). Mock-up: board B of https://claude.ai/artifact/9cfHwFpS25e2BBZikduSTo.

- **A film is a set of places, shown one at a time** as a drawn scene (Inscryption's cabin,
  Darkest Dungeon's curios). Each place holds 4 or 5 tappable things, each tagged with its Time
  cost.
- **Moving between places costs Time.** Other places sit in a strip of tabs above the scene,
  each showing what it costs to go there.
- **An act break changes the places**: new ones open, old ones close or change.
- **The cast never splits up.** Everyone moves together, so there's no one to send anywhere.
  Splitting up means too much micromanagement. Handing an item to a friend works anywhere.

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
  later".
- **Only the cast fights.** Everything a character carries and knows counts in the battle.

### Run variety

2026-12-16, per user direction. Each run draws its own content so no two tapes play alike:

- **Friends come from a pool.** The film lists 11 possible friends; each run seats a different
  five at its friend spots. Only the lead is fixed.
- **Items have a tier (1 to 3) and tags** (blade, blunt, light, fire, throw, gear, food, meds).
  Searches draw by tier and tag, so a fridge still turns up food. Picks draw three fresh offers
  each run. A few story items stay fixed to their spot (the machete on the bench, the gas can).
- **Skill picks draw from every skill that isn't a friend's own.**
- **Travelling hints at the haul.** The travel preview names the two kinds of item a place most
  likely holds, and whether a skill or a friend waits there, so a run can chase a plan.
- **Slightly fewer items a run**: a search costs 0:04, up from 0:03. A pilot that grabs
  everything nearby found about 13% less (11.1 items down to 9.6).

### Healing

2026-12-16, per user direction. No free healing between acts. Health carries from one attack
to the next, and it only comes back through something the player chose and assigned: an item
someone carries (used in Prep for Time, or firing on its own in a fight) or a skill someone
holds.

## Placeholder values (flagged, not decided)

| Value | Placeholder | Why |
|---|---|---|
| Hand to a friend | free | Cheap enough that the hand is about who, not when |
| Item slots | 2 per character | Per user direction; listed so it can be tuned |
| Skills on recruit | 1 per friend | Proposed starting point |
| Things per place | 4 to 5 | Matches the old tag cap |
| Travel between places | 0:02 to 0:03 | Close to a search, so leaving is a real spend |

## Open questions

- **Can the cast split up?** Sending a friend to search the shed while you stay at the cabin
  is the genre's oldest mistake and would double what one stretch of Time buys. It needs a
  price, such as whoever is alone when he attacks fights alone. Shipped as "together" until
  decided.
- **Where do skills come from?** Proposal: each friend arrives with one, and choices in a film
  offer one of two.
- **How many skills can a character hold?** Unbounded skills drift toward the stacking a cap on
  items avoids.
