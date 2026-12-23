# Run the County 1.8.90 dev-57

Four cities, each on its own island, and a new street crowd. Built from the 1.8.86 dev-53 release by `build54.py`, which applies
everything in `patches/`. The world is the county's world with the cities merged in by `tools/world/merge_city.py`.
It installs over 1.8.88 dev-55 (version code 10897, same signature) and keeps the save.

## New since 1.8.88

- **London, Bristol, Liverpool and Manchester**, each on an island of its own with London in the middle of the map. Real streets, rivers
  and buildings, with the well-known ones modelled by hand. Each has an airport, its own buses and its own look.
- **Bridges** that belong to the road network, from main road to main road, and footbridges where islands lie close together.
- **Buildings** checked in every city: level with the street, doors at street height, canopies and hanging signs above head height, and shop
  names and fronts that differ. The Oracle has a proper entrance. Clifton Suspension Bridge has no legs in the gorge.
- **People.** 58 textured bodies and 109 moves cut from motion recordings. They argue, chat, use phones, jog, sweep, drink at night, put up
  umbrellas, picnic and kick a ball about in the parks, and sit properly in pubs and cafes. They dress for the city, the weather and the hour.
- **Local voices.** 664 new street lines with London, Liverpool, Manchester, Bristol and Berkshire voices, with lips that move in time.
- **Drivers and passengers** in the cars. Traffic goes round a stopped car, does not lock up at junctions, and waits less at red lights.
- **Smaller radio files.** 33 tracks are now Opus (`tools/radio_opus.sh`), which keeps the installer under 400 MB. Music is unchanged in loudness
  and top end; talk shows lose 1 to 2 dB above 8 kHz. Track names in the save stay the same. The five nightclub tracks are still MP3.
- **Credits** for the map, the people, the cars and the sounds, under Settings.

`docs/CITY-ISLANDS.md` explains how a city is made and how to add the next one. `docs/SOURCES.md` lists every source and licence.

## Tested

All in a browser that draws in software. **Not yet run on a real phone.**

- A save made in 1.8.88 opens in this version with the same place, money, health, cars and jobs.
- The eight regression suites pass.
- All 6,035 checked tiles build. Of the entrances, 68 doors and 114 windows are still more than 35 cm into rising ground, and 37 low parts are
  under it. Every awning is at least 2.07 m up and every bracket sign 2.12 m.
- Each road bridge driven both ways with no wrong heights. Each footbridge walked from end to end.
- Reading, Bracknell, Windsor and the four cities visited by day, night, rain and fog with no errors.
- All 38 radio tracks play and jump to the middle, and a podcast resumes where it was left.
- Taking a car from its driver, shooting, a crowd running, and an arrest by officers on foot.
- Trafalgar Square watched for five minutes: longest wait 46 seconds, at a red light. Before the fix 25 to 29 cars stood for over 75 seconds.

Against 1.8.88 in the same browser: ready in 8.7 s (was 8.3 s), 246 MB of script memory (was 154 MB), 725 MB of graphics memory (was 714 MB).
Drawing a busy London street takes 214 to 240 calls and 0.8 to 1.6 million triangles.

## City data

`citydata/` holds the finished tiles, roads and map pictures that `tools/world/merge_city.py` joins to the county's world. The raw sources
(map extract, ground heights, footprints) are not kept here.

## Test tools

`tests/` holds the checks used above: `baudit.cjs` and `bsum.py` (buildings), `bdrive.js` and `footwalk.js` (bridges), `trf.js` and `jam.js`
(traffic), `acts*.js` (crime and police), `tour.js` (all places), `indoor.sh` and `shots.sh` (pictures), `loadt.cjs` and `mem.js` (cost).

Installer: 417,561,432 bytes, SHA-256 `8743f423f6818c01d4692b66819b470e2ea64b4f1cb71530ca334f3a0eedec41`.
