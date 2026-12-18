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
  character focuses them. Since 2026-12-18 the tray shows the Final Girl's deck and each
  friend's traits; there are no item slots.
- **Searching is a gamble.** Drawers, chests and fridges hide their contents until searched.
  Some archetypes can reduce the variance.
- **Never too many tags on the board.** Clutter is a bug.

2026-12-16, per user direction (after playing the first prototype):

- **Every action is a real choice.** The prototype's Prep was "click whatever's there". Three
  levers fix it:
  - **Time is tight.** The stretch before an attack buys roughly half of what's on offer.
  - **Choices exclude each other.** Choose-one rewards (Slay the Spire's card pick), options
    that leave, and since 2026-12-18 the deck itself: a weak card thins out the good draws, so
    walking past an item can be the smart move.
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
  Splitting up means too much micromanagement.

### Runtime and marks

2026-12-18, per user direction:

- **A film runs about 90 minutes**, like a real one. The prototype's 60 is a placeholder.
- **Attack marks are fixed on the scrub bar.** Fights do not spend Time (see `battle.md`), so
  each Prep stretch is exactly as long as the scrub bar shows.

### Cards, friends and skills

2026-12-18, per user direction. Replaces "every character holds two items", handing items to
friends and items lost with their carrier (decided 2026-12-16). Managing several inventories
was tedious.

- **Only the Final Girl carries things, as a deck.** Picking up an item adds its card to her
  deck. Nothing has a slot, so there is no full hand to manage.
- **Skills are what friends bring; cards are what she carries.** Friends never hold cards and
  skills never become cards.
- **Skills come in two kinds:**
  - **Prep perks** bend Time: cheaper searches, travel or recruiting, extra search draws. They
    stay the only thing that bends Time.
  - **Friend traits** fire on their own in a fight: when the friend acts, when he targets
    them, at round start, when they're low.
- **A friend's skills die with them.** Losing the map nerd makes every search dearer for the
  rest of the film.
- **The Final Girl has one built-in trait** (Second wind). Everything else she gains is cards.
- **A skill pick offers a mix**: cards for her deck, or a trait taught to a friend. Each offer
  shows which kind it is with a quiet mark (a card frame or a friend silhouette). Taking a trait
  asks which friend learns it, with each friend's preview.

### Setups

2026-12-18, per user direction:

- **A setup spends Time now for an effect waiting at a later fight.** One shape in the engine
  for all of them.
- **Traps fire at the start of the next fight**, before beat 1, then are used up. Location
  doesn't matter. A trap waits as a small glyph by the clock.
- **Finale setups** bring dawn sooner (the payphone, the radio) or unlock the film's exit (the
  keys, gas for the car).
- **A setup that is worth it every run is free, not a choice.** It should cost more or carry a
  catch.

### Trash cans

2026-12-18, per user direction:

- **A rare spot that removes one card from her deck** for Time. One use per can, so a thin-deck
  run can't camp at it.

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
- **Each film's loot pool answers its killer** (2026-12-18): fire and doors against a spawning
  killer, wake-up cards against a dream killer.

### Healing

2026-12-16, per user direction. No free healing between acts. Health carries from one attack
to the next, and it only comes back through something the player chose: a card in her deck or
a friend's trait.

## Placeholder values (flagged, not decided)

| Value | Placeholder | Why |
|---|---|---|
| Traits per friend | 2 (their own plus one) | Stops one friend becoming the whole build |
| Skill picks that offer a trait | About one in three | Too few starves friend builds; too many stalls her deck |
| Trash a card | 0:04 | Same as a search |
| Set a trap | 0:04 | Same as a search |
| Things per place | 4 to 5 | Matches the old tag cap |
| Travel between places | 0:02 to 0:03 | Close to a search, so leaving is a real spend |

## Open questions

- **How does Prep fill 90 minutes?** The move to 90 was partly because fights would spend Time.
  They don't, so all of it is Prep: half again what the prototype has. Either Prep costs scale
  up, or the film stays nearer 60 and the length is flavour. To settle by playing.
- **Can the cast split up?** Sending a friend to search the shed while you stay at the cabin
  is the genre's oldest mistake and would double what one stretch of Time buys. It needs a
  price, such as whoever is alone when he attacks fights alone. Shipped as "together" until
  decided.
- **Teaching a friend is a bet on them surviving.** If trait offers keep feeling like traps,
  bias them toward the healthier friends.
