# Run the County 1.8.91 dev-58

New hands and guns, buildings that come apart, a new Zombies game, a new plane drop, five airlines to fly, and better walls, light and
coasts everywhere. Built from the 1.8.86 dev-53 release by `build54.py`, which applies everything in `patches/`.
It installs over 1.8.90 dev-57 (version code 10898, same signature) and keeps the save.

Installer: 415,684,261 bytes, SHA-256 `4c828fdfbf7803926c743cd629fe599282a85fa2d2226a30d4ae49bc38617dd2`.

## New since 1.8.90

- **First person.** Bare hands in a jacket, with joints that close round each grip, and 36 rebuilt guns with moving parts. Reloads, draws,
  sprinting, a check of the gun when idle, flying cases and dropped magazines. The same hands hold steering wheels and aim out of car windows.
- **Clear windscreens.** In 1.8.90 every car's windscreen was dark from the driver's seat. That was a fault of 1.8.90 and is fixed.
- **Destruction.** Walls break into their own bricks, panels and glass. Holes stay open, floors come down, rubble piles up, and garden walls and
  fences fall apart.
- **Zombies: Blackmoor Works.** A first-person night shift with five kinds of infected and a boss, power to restore, grenades, first aid, an
  ending with a grade, and Overtime (waves without end). It is on the phone, under Outbreak. The street outbreak uses the new infected too.
- **Drop Zone.** Choose an island and a random district is picked. The jump is from a cargo plane with a crew, then parachutes, supply drops,
  a closing wall of static, a kill feed and a result screen.
- **Five airlines**: Sleazy Jet, Ruin Air, Pui, Brutish Airways and Verging Atlantic. Each has its own aircraft, livery, cabin crew and flight deck,
  waits at every airport, and flies overhead.
- **Buildings.** New walls, roofs, glass, office fronts and rooftop plant in every city and in the county. Old Trafford was modelled again
  after the real ground. Anfield, the Etihad and Everton's ground have real pitches, steps, boards and names.
- **Light.** ACES Filmic picture, sharp sun shadows under trees, contact shadows, foliage that differs from tree to tree, moonlit sea at night.
- **Cars cast a sun shadow at Medium quality too.** It used to be switched off at that setting.
- **Nothing flickers when you walk.** Shadows and white road lines hold still.
- **Coasts.** River walls and bridge piers reach the bed; distant shores have sand, fields and rock.
- **Doors, porches and windows** clear of the ground; straight kerbs; no two shops in a city share a name.
- **Smaller things.** The Range Rover is painted all over (its lower half was white). A stolen car is saved with you while you sit in it, and
  a save that names a missing car puts you on your feet. A quick tap on a button is never lost.

`docs/CITY-ISLANDS.md` explains how a city is made. `docs/SOURCES.md` lists every source and licence.

## Tested

All in a browser that draws in software. **Not run on a real phone.**

- Saves made in 1.8.88 and 1.8.90 open in this version with the same place and money.
- The eight regression suites pass on the final build.
- The game was started from the packed installer files: title screen, saved game, voices and radio work, no errors logged.
- Zombies entered from the phone, fought, lost, retried and left. Drop Zone played from the island picker to the win screen and back to
  town. A Pui jet boarded at its stand and flown off.
- Guns fired and reloaded on foot and from a car. 42 vehicle models checked for paint, nine from the driver's seat.
- Low, medium and high quality, seven places in rain, fog, sun and at night: no errors logged.
- All 38 radio tracks play; all 1,107 street voice files are present.
- Against 1.8.90 in the same browser, frames took 10 % less time in Bristol, 30 % less in Manchester and 13 % more in London (single runs that
  vary by a few per cent).

Not tested: a full match with a real controller, the frame rate on a phone, and sound by ear.

## City data

`citydata/` holds the finished tiles, roads and map pictures that `tools/world/merge_city.py` joins to the county's world. The raw sources
(map extract, ground heights, footprints) are not kept here.

## Test tools

`tests/` holds the checks used above. The most useful: `up.sh` and `ev.sh` (start a page, run code in it), `sv.sh` (streets), `guns58.sh` and
`gunrun.js` (guns), `dzl.sh` (Drop Zone), `jb.sh` (jets), `mean.sh` (frame cost), `fl.sh` and `roadfl.py` (flicker), `carline.js` (cars).
