# Run the County 1.8.94 dev-61

Real crashes, no first mission, better walking, and a map that reaches every island. Built from the 1.8.86 dev-53 release by `build54.py`,
which applies everything in `patches/`. It installs over any earlier dev build and keeps the save. Unchanged and not copied again: `www` (sounds,
models, pictures), `citydata`, `tools`, `opus58.sh` and `Sign54.java`, all in `builds/1.8.92-dev-59/`.

Installer: package `uk.greencounty.county1812`, version code 10901. Unsigned file: 412,801,864 bytes, SHA-256
`8ca2e5e5326c74aa20cda0e5e38b1e43a2fe17274f6f8462f36c7cccbe973236`. Signed file `Run-the-County-1.8.94-dev-61.apk`: 413,630,958 bytes, SHA-256
`d8e909fd287773daed5227e87e9e85f1af09b8c6a39befe81f753695e6b45691`, same certificate as every earlier version. 5.5 MB smaller than 1.8.93.

## What changed

- **Cars and people** (`src/rag61.js`). A person or zombie hit by a car is a loose body with weight: 15 points, joints with limits, tested against
  the car's real shape many times a second. They fold over the bonnet, go over the roof, are pushed aside, or go under and the wheels bump over them.
  They slide off a car that drives on within about five seconds. The car loses speed, dents, and can get a cracked windscreen and blood. People who survive get up again. The same goes for police officers and for the player on foot.
- **Limits that keep it believable.** A blow is never harder than the speed the two are closing at, and a body never leaves faster than what pushed it.
- **Cars and cars** (`src/pair61.js`, `src/dents61.js`). Metal crushes and stays crushed instead of springing back. Weight, where it hits and
  the angle decide the spin. Bodywork dents where it was hit, and parts and glass come off. The player's engine takes about a third less damage per crash than others.
- **Bikes.** The rider is thrown, and the bike falls and slides as a loose object of its own.
- **First mission removed** (`patches/99_zzz_open61.py`, `tools/strip61.py`). Ollie's call, the drive, the fight, the cutscenes, his model, the voice
  files and Cal's lines about it are gone. A new game starts in the street, free to roam. The football team-mate called Ollie and the two optional paid jobs (Mick, Trevor) are still there.
- **Walking** (`src/gait61.js`). Feet stay where they are put down, steps follow the real speed, and people speed up, slow down and turn with weight. This covers
  the crowd, police officers and every other detailed character.
- **Map** (`src/map61.js`, `tools/mapsea61.py`). The old edge was just north of Reading's own map. It now reaches every island, zooms out to all of them at once, has an
  Islands button to jump to each, and places can be picked and routed to everywhere. City maps no longer paint sea over the island next to them.

## Tested

All in a test browser on a computer with a software graphics driver, **not on a phone**. Frame rate could not be measured.

| Check | Result |
|---|---|
| People hit at 9 to 56 mph, front, side and reversing; saloon, SUV, bus | knocked down, thrown or pushed at believable speeds, no errors |
| Zombies, one and in groups of six | all go down, no errors |
| 14 people hit at once | 14 loose bodies, about 2 to 4 ms per step on the test computer, no errors |
| Bikes into cars and vans | rider thrown, up again after about 5 s |
| Level 3 police pursuit of a parked car | police arrive, box it in and arrest, no errors |
| Ordinary traffic, 288 cars in four places | no crashes |
| Night Bus in Liverpool, into round two | plays and scores, no errors |
| WebGPU, High and Medium | 714 and 686 shaders, 0 refused |
| True first start from the packed files, default settings (WebGPU, High) | menu, then the street; 730 shaders, 0 refused. The 3D picture itself was not captured in this run |
| New game | no call, no cutscene |
| UFO scene | starts and ends normally |
| Map | reached and routed to Reading, London, Manchester, Liverpool and Bristol |
| A save from 1.8.90, opened from the packed files | same money and place |
| Eight regression suites | all pass |

## Rebuilding

1. `build54.py` with the extracted 1.8.86 `assets/www`, onto a tree that holds the files of 1.8.92.
2. Copy `www/` from this folder over it, then run `tools/strip61.py` and `tools/mapsea61.py`.
3. `pack54.py ORIGINAL.apk TREE OUT-unsigned.apk 1.8.94 10901`, then sign with `Sign54.java`. The key is not in this repository.
