# First playable prototype

Built 2026-12-15, rebuilt 2026-12-16, and rebuilt again 2026-12-18 per user direction around
the card fight in `battle.md` and the Final Girl's deck in `prep-phase.md`.

## The loop
1. **Menu**: a rainy storefront, Reel Time Video in neon. "Walk in".
2. **Shelf**: Camp Bloodlake is the only tape you can rent.
3. **Tape insert**: static and a PLAY OSD, then the film starts.
4. **Prep**, one act at a time. A card names the act and what his next attack brings. The HUD
   keeps that warning under the clock, with a quiet glyph for each trap set and each call for help.
   - Tabs along the top are the act's places, each with its travel cost. The travel preview
     says what the place most likely holds.
   - The scene holds the place's spots, each with its Time cost: searches, things lying around,
     friends to recruit, picks, setups ("Call the sheriff", "String a tripwire") and trash cans.
   - Everything found goes into her deck. The deck button in the tray opens it; food and meds
     can be used from there for Time.
   - Picks offer cards and traits. Teaching a trait asks which friend learns it.
   - A trash can throws one card out of her deck, once.
   - Spots that will be gone before the next attack flicker. The preview names anything a
     spend would lose.
5. **Fight**: when the clock reaches his mark. Each round lays his swings out on an 8-beat strip
   (damage and who he's after), and each friend's turns under them. Tap a card to put it on its
   earliest beat; drag it later along her row. Before Go, the strip and the bars show what the
   round will do: his lost or moved swings, softened hits, and the health everyone ends on.
   Go plays the round beat by beat, at 1x or 2x.
6. Three acts: Check-in, Lights out (the power is out), Last stand (he wears a mask). A mid-film
   fight ends when his bar reaches the next notch. The finale ends when he dies or the sun comes up.
   Nadia falls → THE END.

## Placeholder values (flagged, not decided)

| Value | Placeholder | Note |
|---|---|---|
| Runtime | 1:00 | Marks at 0:40, 0:20 and 0:00. 90 minutes is still open |
| Search / take / recruit / pick / use / setup / trash | 0:04 / 0:01 / 0:04 / 0:02 / 0:01 / 0:04 / 0:04 | Travel 0:02 to 0:03 per place |
| Hand, energy | 5 cards, 3 energy a round | |
| Starting deck | 3 Shove, 3 Duck, 1 Scream | Deck can't go below 5 |
| Cards | 48 in `src/data/items.ts` | Big cards give more per energy than small ones, paid for by landing late. Every number is a placeholder |
| Friends | Heavies hit 3 once, tanks 1 twice, quick friends 1 three times, support 1 | Weak on their own: a friends build comes from traits, Rally and Pep |
| His health | 75 for the whole film, notches at 60 and 35 | Overkill carries up to half of the next fight's segment |
| Mid-film stalling | After round 3, each round his swings hit 1 harder | So a fight can't stall |
| Finale | 6 written rounds, armor 1, then he keeps escalating | Dawn after 6 rounds, 1 sooner per call for help (at least 2) |
| The dark | Without a light, friends act a beat later and cards are 1 slower | Any light card in her deck, or Night eyes |
| Targeting | Loud friends first, else lowest health | |
| Trait cap | 2 per friend | |
| Leaving | Penny at 0:50, the machete at 0:44, Moss at 0:30, the gas can at 0:10 | |

A pilot that takes the cabin's four spots and waits loses every film, mostly in acts 2 and 3.
A random pilot wins about 1 in 300. That only shows every run ends. Balance is for playing.

## Not in yet
- Escape. No film has an exit yet.
- The trickster killer and hidden intents.
- Molotov art: PixelLab's filter refused it three times, so it shows initials.
- More than one film, meta progression.

## Open questions this raised
- **Tap and drag.** Tap puts a card on its earliest beat, drag moves it later. Confirm by playing.
- **Burn still stacks.** The road flare dropped to Burn 3, but the lighter and the flare played
  every round still build a big tick in the long finale. If it still dominates, burn could
  refresh to the higher value instead of adding.
