# Run the County 1.8.92 dev-59

Night Bus: a new zombies game with a bus depot in each of the five cities. The street outbreak keeps the town's people in it, first-person
fists and knives work, and there are far more voice lines. Built from the 1.8.86 dev-53 release by `build54.py`, which applies everything
in `patches/`. It installs over 1.8.91 dev-58 (version code 10899, same signature) and keeps the save.

Installer: 419,141,538 bytes, SHA-256 `26b6c942d9510e49646001bb40ae415c0bb6b4dc927a4b2fd6b5a4c406665401`.

## New since 1.8.91

- **Night Bus.** Hold the bus depot, earn points, open the doors and ride the bus round the city while the dead climb on. Reading,
  Manchester, Liverpool, London and Bristol each have their own depot, bus, route, colours and sights. Rounds, boarded windows, guns on the
  wall, a lost-property box, drinks, power-ups, power to restore and a driver with opinions. It is on the phone, under Outbreak.
- **Better zombies.** Torn clothes, open wounds, wet blood, limbs and heads that come off. They climb through windows, go round you, crawl
  when their legs are gone, and board the bus. The new infected are in every zombies mode.
- **Open-world outbreak.** Start it on any street in any city. The people stay: they run, get caught, and get up again as zombies in the
  same clothes. Police fight back. You can save people. It spreads by level, cars burn, and mist comes in as night falls.
- **First person.** Punches, kicks, stamps, dodges and stabs are all visible and land where you look.
- **New knives**, a Rambo-style one among them, each held properly, with several stabs, slashes and chops.
- **562 more lines for the main character** (910 in all): kills, zombies, knives, police chases, weather, cities, and standing about.
- **1,157 more lines for people in the street** (2,264 in all, up from 1,107), in each city's accent. In the
  tests below a line never came back until at least six other people had spoken; before, the very next person could repeat it.
- **Two songs removed**, Feel It and Manchester Is Red, to make room. The radio has 36 tracks.
- **Fixed.** Bodies fall where they stand (they could fly several metres). A save opened with a gun in hand shows Fire, not Hit.

`docs/CITY-ISLANDS.md` explains how a city is made. `docs/SOURCES.md` lists every source and licence.

## Tested

All in a browser that draws in software. **Not run on a real phone, and nobody has listened to the new lines.**

- The game was started from the packed installer files with a save made in 1.8.90: same place and money, no errors logged.
- The eight regression suites pass on the final build.
- Night Bus played in all five cities, with full laps on the bus; death, restart and leaving. Low quality checked in London, touch layout in
  Bristol.
- The outbreak run in all five cities; Endless Swarm and Evacuation started from a fresh page.
- Every voice, DJ, news and story recording decodes. All 36 radio tracks play.
- Against 1.8.91 in the same browser, Reading and Manchester were no slower. London's frames took about 11 % longer (two
  runs each; the same place varies by up to a third from run to run, and one detailed parked car stood in view only in the new runs).

Not tested: a full match with a real controller, the frame rate on a phone, and sound by ear.

## City data

`citydata/` holds the finished tiles, roads and map pictures that `tools/world/merge_city.py` joins to the county's world. The raw sources
(map extract, ground heights, footprints) are not kept here.

## Test tools

`tests/` holds the checks used above. The most useful: `up.sh` and `ev.sh` (start a page, run code in it), `sv.sh` (streets), `guns58.sh` and
`gunrun.js` (guns), `dzl.sh` (Drop Zone), `jb.sh` (jets), `mean.sh` (frame cost), `fl.sh` and `roadfl.py` (flicker), `carline.js` (cars).
