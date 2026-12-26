# Run the County 1.8.98 dev-65

Street races on open roads, and every city now has a motocross track, a go-kart track, nightclubs, grow houses, banks and jewellers. It installs over any earlier dev build and keeps the save.
The complete game of this version is in `game/www`. `game/build.sh` builds its code from `game/base` and the `patches/` and `src/` here.

Installer: package `uk.greencounty.county1812`, version code 10905. Unsigned file 417,067,328 bytes, SHA-256
`c99b7ff5a85c149034ff58694b0a16f1c6bfa1f42cce1561df6f5adacd484b72`. Every file in it was compared with `game/www`: identical (only `characters/soldier.glb`, which the game no longer
uses, is left out). Not signed yet.

## What changed

**Street races with no barriers** (`src/street67.js`, phone: Races, Street)

- 15 routes: London 3, Manchester 3, Liverpool 2, Bristol 3, Reading 3, Bracknell 1. True loops or sprints: no road is used twice, no U-turns.
- **No walls, no hoardings, no marshals.** Traffic, people and police are all still there. Drivers hear you coming and pull over.
- Bet up to £10,000 a head: the winner takes the pot, second gets the stake back. The police may turn up (can be switched off).
- **After dark there is a car meet at the start**: cars with lights underneath, people standing round them.
- Walls can also be switched off for the existing city circuits.
- With friends online the roads are empty, because every phone has its own traffic.

**In London, Manchester, Liverpool and Bristol**

- A **motocross track** each (Docklands, Cotton Mill, Mersey Sands, The Downs) with their own terrain, stands and jumps.
- A **go-kart track** each (London and Manchester indoors on two levels, Liverpool and Bristol outdoors).
- 9 **nightclubs** with their own look, doormen and queues at night; 23 **banks** with tellers and a vault; 9 **jewellers** with five cases to smash; 23 **grow houses** to raid, and a weed buyer in every city.

**Racing faults put right (old ones too)**

- Rivals more than 500 m away took every corner flat out. They now brake and accelerate like the ones you can see.
- Rivals that tangle are put back on the road; rescued cars never land on top of another car.
- Kart tracks with a bridge counted laps twice.
- Motocross: whoever flew over the tyre wall could not get back. The game now puts you on the track again after a few seconds.

## Checked

In a browser with a software graphics card, my car driven by the game's own driver:

| Test | Result |
|---|---|
| All 15 street routes | no gaps, no U-turn, no road used twice (one sharp corner of 134 degrees in Manchester) |
| 11 street races, 60 to 130 s each | everybody moves, no pile-up; one reset |
| One street race to the finish (Manchester, 6.7 km) | rivals finish in 240 to 257 s; my car lost time behind an ambulance parked at an accident |
| Motocross, 110 s on each of the four tracks | all six riders lap (1.4 to 2.4 laps), few falls |
| Karts, about 100 s each | rivals 2.2 to 3.1 laps, laps count properly on two levels |
| All 64 clubs, banks, jewellers, grow houses | entered and left, no errors |
| Robberies | bank: teller and vault £38,357; two jewellers about £13,900 each; grow house to buyer £1,840; alarm and police every time |
| Police in a street race | wanted level after 74 s, 6 cars |
| Online with two pretend friends | street race started together, no errors |
| Frame cost, old version against new | the same within measuring noise (new parts about 0.1 ms) |

All 49 text screens, the eight older test suites, the 21 server tests, and 13 game modes and saving without internet.

Not tested: a real phone, real friends on real phones, every street race to its finish.

## For the next helper

- Places, tracks and doors of the four cities are generated: `node tools/city67/mkdata.mjs` writes `src/sites67.js` and `src/tracks67.js`. Site numbers: clubs 8810 on, banks 8830 on, jewellers 8860 on, grow houses 8880 on. Do not renumber, saves refer to them.
- **The motocross data must stand before the list of courses in `worker.js`** (`var qe=`), or trees grow on the tracks.
- New street routes: `tests/search67.js` tries hundreds of routes in an area and scores them; `headon67.js` and `uturn67.js` check them.
- `way67` = traffic gives way, `knot67` / `past67` = tangles, `far67` = rivals out of sight, `heat67` = police, `pot67` = bets, `Night67` = car meets and club queues.
- `tests/cam67.js` replaces the camera (used for the trailer).
