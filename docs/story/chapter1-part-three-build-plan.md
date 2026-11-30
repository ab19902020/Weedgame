# Weedgame · "Part three" (second Kez job) · build plan

Base: `grok/chapter1-opening` @ aa31e56 (v0.60.0). Plan only: no code changed or pushed.
Proposed branch: `grok/chapter1-part3`, cut from aa31e56. Target version v0.61.0, versionCode 64.

## Order of work
1. **Data and flow skeleton.** Add a new step list to the story data, either a second mission in
   `www/data/story/chapter1_opening.json` or a new `chapter1_part3.json` loaded by the same `Story` runner.
   Steps: `kezHouse` (cutscene) → `getBmw` → `race?` (optional) → `p3d1` → `p3d2` → `p3d3` (no-show) → `enterHouse` →
   `knockout` (cutscene) → `wake` (explore, loot) → `driveBack` → `arrest` (cutscene) → `end`. Add the dev menu jumps
   and the save checkpoints first, so every later beat can be jumped to and tested on its own.
2. **Kez's house and the BMW hand-over** (beat 1). This reuses the Smudge kitchen-scene pattern.
3. **The two normal drops** (beats 4–5). These reuse `step_drop` and `handover` unchanged, so they're cheap to
   bring up early.
4. **Drop 3 no-show, the house, the knockout and waking up** (beats 6–8). This is the biggest piece of new
   interior and cutscene work.
5. **Loot box and pistol unlock** (beat 8). Small, but it needs a weapon-ownership gate (see the conflict below).
6. **The Kez arrest scene** (beat 9).
7. **The Porsche challenger and the 1v1 race** (beats 2–3). I'd do this last because it carries the most risk;
   the chapter is fully playable without it, since declining is a valid path.
8. VO script lines (export only, still no audio), unit tests, the simulator (drive times, race beatability),
   headless screenshots, version bump, READMEs, then the MCP push in small commits.

## Beat by beat: what's reused and what's new
| Beat | Reuses | New |
|---|---|---|
| 1 Kez gives the BMW and three drops | `cutscene.js` Director/closeUp/overShoulder, cast and walk helpers, interiors `goInside`/`goOutside`, `ensureCar` (with a different model, paint, plate and tune), phone texts | A Kez character look, Kez's house site (a `sites.json` entry, or a reuse of the existing **Trap house, Drovers Way, Woodley** interior), the hand-over cutscene script, BMW handling tune |
| 2 Porsche finds Dez anywhere and pulls alongside | `traffic.add` with model `porsche911`, `followPath` and route-to-player from `chase.js` (car 1's "spawn behind, follow the trail" logic), siren-less horn (`G.audio`) | A "challenger" controller: spawn out of view behind the player, catch up, match speed alongside (lateral offset, keep-left), horn beeps, then wait at the player's side. An Accept/Decline prompt (story prompt chip plus a key/pad binding) |
| 3 1v1 street race, £250 for a win | `racing.js` `buildRace(net, waypoints)` (already used for custom races), `prepare`, `racingDriver` AI, gates/checkpoints, HUD, results, `me.cash` (as races pay prizes today) | A **1v1 mode** in `racing.js`: one rival (the Porsche that's already on the road, not a fresh grid), a rolling or side-by-side start where you are instead of at a gantry, a fixed £250 prize for 1st and nothing otherwise, and a return to the story when it finishes. Rubber-band tuning so the Porsche is beatable in the BMW |
| 4–5 Drops 1–2 normal | `step_drop`, `handover`, drop zones, nav, weather stages, wreck retry | Data only: two drop locations and lines |
| 6 Drop 3 no-show; the minimap says to enter the house | `step_drop` arrival, `dropZone`, the minimap marker icons (`markers.js` with `drawMarkerIcon`), the interiors door prompt | A no-show branch (timer, then a Kez text), a door marker on the chosen house, the "Enter the house" objective. The house has to be an enterable interior (procedural `interiorPlan` houses already exist: about 180 terraced, semi, detached and similar) |
| 7 Knockout cutscene; the last bag taken | Director shots, cast and walk, `makeBag` prop, `fade`, letterbox, skip | Attacker approach from behind (a walk with an over-the-shoulder shot), a hit, Dez's collapse (procedural `down` reaction or a lying pose on the rig), the bag carried off, fade to black. A "bag count" in story state (3 → 0) |
| 8 Wake up, explore, loot box with the pistol | Free movement inside interiors, the interiors prompt/use routing (`act:'story'`), weapon models (`weaponsData.js`: Glock 19 "pistol"), the weapon wheel | A loot-box prop with an open animation and a pickup prompt; a **weapon-ownership list** (`me.weapons`) saved with the brothers, with the wheel showing only owned weapons; a "New weapon: Pistol" banner |
| 9 Drive back; Kez put in a police car | `police.js` officer looks and police car model, `traffic.add` police with lights, Director, `handoverShot`-style framing, `wanted.js` cuffing as reference only | An arrest cutscene: two officers walk Kez (cuffed pose) to the car, the door, him seated, the car drives off. Then the end card, save, and back to free roam |

## Conflicts with what's there now
- **Car:** the opening gives Dez the *Fauxhall Corsette* hatch with the `banger` tune (story car id `dez-car`).
  Part three swaps it for the BMW. Do we keep the banger saved and parked, or replace it?
- **Weapons:** every weapon, the pistol included, is already on the weapon wheel for free (`hud.js` `buildWheel`
  lists all of `WEAPONS`; ammo is unlimited). "His first weapon" needs a gate. Options: (a) gate all weapons behind
  ownership, which changes current sandbox play, or (b) gate them only while Chapter 1 is unfinished, or (c) leave
  the wheel alone and make the pistol purely a story pickup.
- **Hero:** the player is the Cal rig with the cow-head mask as Dez. That carries on as before; the knockout and
  waking poses will be done on that rig.
- **Kez's house:** it doesn't exist yet. In the opening, Kez is only ever on the phone.
- **Opening ending:** the final call ends "Big day tomorrow". Part three fits as the next day, but the opening's
  clock and weather hand back to free roam, so part three needs its own weather timeline (or none).
- **Police:** `police.js` and `wanted.js` run emergent police only, with no scripted NPC arrest. The arrest will be
  a cutscene with story-owned officers and a story-owned car, kept out of the wanted system.
- **Race prizes:** races already pay `me.cash`, and 2nd and 3rd take a share. The 1v1 needs its own payout rule
  (win only).

## Open questions for the user
1. **Which BMW?** `bmwm3` (M3 saloon, sporty, a fair match for the Porsche) or `bmwx3` (X3 SUV, slower, heavier)?
   The M3 makes the race winnable without much rubber-banding.
2. **Kez's house:** where is it? Should I reuse the existing *Trap house, Drovers Way, Woodley*, or put him in a
   terrace near Whitley (where Smudge is)?
3. **Race:** where does it go and where does it finish? A fixed route (for example, from wherever the Porsche pulls
   up to a set landmark), or a sprint to drop 1? How long, and can it go on the A-roads or the M4?
4. **Starting part three:** a new map marker at Kez's house after the opening, or a phone call or text from Kez
   (straight away, or the next in-game morning)?
5. **Kez:** is he the same cousin Kez from the opening (same voice and look)?
6. **Drop-3 house:** which street? Any preference for kind (terrace, semi), and should it be in Whitley like the
   opening drops?
7. **If he declines or loses the race**, does the Porsche just leave, or can he be challenged again later?
8. **The banger:** what happens to it once he has the BMW?
9. **The pistol gate:** option (a), (b) or (c) above?
10. **After the arrest:** an end card ("Chapter 1 · Part 3"?), back to free roam, and should Kez's contact go
    silent?
11. **Weather and time:** the next morning and sunny again, or carry on from the opening's night?

## Risks and simplifications
- **The Porsche finding you anywhere** means routing from off-screen to the player across the whole map. I'll
  spawn it on the road network out of view (behind the player, within about 300 m), catch up with rubber-banding,
  and teleport it nearer if it falls a long way behind. Pulling alongside at speed in traffic is fiddly: it holds
  an offset lane and gives up and retries if blocked.
- **A 1v1 race started mid-road** has no gantry grid, so it needs a rolling start or a "pull over and line up"
  moment. I'd go for the second: both stop, a 3-2-1, then go. Traffic stays on unless you say otherwise; the grid
  races clear the streets.
- **The knockout** has no ragdoll. It's a scripted collapse pose plus a fade, and the wake-up is a get-up animation
  blended from the `down` reaction.
- **Loot box:** a simple procedural crate with a lid tween. No inventory UI beyond the wheel.
- **The arrest** uses procedural people (officers) and a cuffed pose made from the existing pose set (hands behind
  his back may need a new pose). The police car is the existing `police` model, with door animation only if the
  model supports it. Otherwise it's a fade cut.
- **No audio**, same as before: VO export plus timed subtitles.
- Headless screenshots are slow (around 2 fps in SwiftShader). Budget about an hour for the screenshot run.
