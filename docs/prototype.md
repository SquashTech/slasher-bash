# First playable prototype

Built 2026-12-15 and rebuilt 2026-12-16, per user direction, on the rules in `prep-phase.md`
and `battle.md`: places with hotspots, two items plus skills, timer battles, shifting acts.

## The loop
1. **Menu**: a rainy storefront, Reel Time Video in neon. "Walk in".
2. **Shelf**: Camp Bloodlake is the only tape you can rent.
3. **Tape insert**: static and a PLAY OSD, then the film starts.
4. **Prep**, one act at a time. A card names the act and what his next attack brings. The HUD
   keeps that warning under the clock.
   - Tabs along the top are the act's places, each with its travel cost.
   - The scene holds the place's spots, each with its Time cost: searches, items lying
     around, friends to recruit, and picks (choose one of three items or skills).
   - Spots that will be gone before the next attack flicker, and so does the tab of a place
     that holds one. The preview names anything a spend would lose.
   - The tray shows each character: their role, health, two slots, a diamond per skill, and a
     crosshair on whoever he'll go for first. Items and skills read as keyword lines; tap a
     keyword for what it means. Taking or handing an item shows the receiver's Hit and Swing
     before and after. Tap a slot to use or hand the item over. Tap the focused
     name for stats and skills.
   - Full hands ask which item to leave at the spot.
5. **Attack**: timer bars fill in real time. His bar is the big one under him and thumps as it
   nears full. The top bar counts down until he gives up (or the sun comes up in the finale).
   Speed 1x/2x/4x and Skip.
6. Three acts: Check-in, Lights out (the power is out), Last stand (he wears a mask). Nadia
   falls → THE END. Survive the finale → credits.

## Placeholder values (flagged, not decided)

| Value | Placeholder | Note |
|---|---|---|
| Runtime | 1:00 | Attacks at 0:40, 0:20 and 0:00, one per act |
| Search / take / recruit / pick / use | 0:03 / 0:01 / 0:04 / 0:02 / 0:01 | Travel 0:02 to 0:03 per place |
| Each act's offer | At least 1.5x the act's 20 minutes | Checked by a test |
| Nadia / Rex / Penny / Moss | HP 10/14/7/9, hit 2/4/1/2 every 2.0/3.0/1.2/2.2 s | Lead, Heavy, Quick, Support. Skills: Second wind, Linebacker, Nosy, Camp medic |
| Attacks | 18 HP, 3 dmg / 2.5 s → 26, 4 / 2.4 s, dark → 36, 5 / 2.2 s, armor 1 | Lasts 25 s / 30 s / 40 s |
| The dark | Without a light, everyone's swing takes 1.5x as long | Flashlight, lighter, road flare, Night eyes |
| Targeting | Lowest health, unless someone has Linebacker | Shown as a crosshair in Prep and battle |
| Skill cap | 2 per character (their own plus one) | `prep-phase.md` open question |
| Leaving | Penny at 0:50, the machete at 0:44, Moss at 0:30, the gas can at 0:10 | |
| Burn | Lighter Burn 1 on hit, road flare Burn 4 and gas can Burn 5 at the opening | Gas can was 18 damage, now 15 |

A greedy pilot that grabs whatever is nearest wins about 1 film in 8, mostly losing to the
finale. That only shows every run ends. Balance is for playing.

## Not in yet
- Scene art. Backdrops are shapes drawn in the page; spots reuse the old sprites and item
  initials.
- More than one film, meta progression.

## Open questions this raised
- **Leftover items.** An item left at a spot is gone when the act ends. Fine, or should it
  carry to the next act?
- **A skill pick your focused character can't take.** The spot shows no price. Should it
  explain why, or should picks always go to whoever can learn?
