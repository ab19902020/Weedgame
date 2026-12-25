# Run the County 1.8.95 dev-62

Frame rate, light and city racing. Built from the 1.8.86 dev-53 release by `build54.py`, which applies everything in `patches/`. It installs over any
earlier dev build and keeps the save. Unchanged and not copied again: `www` (sounds, models, pictures), `citydata`, `tools`, `opus58.sh` and
`Sign54.java`, all in `builds/1.8.92-dev-59/`.

Installer: package `uk.greencounty.county1812`, version code 10902. Unsigned file 412,827,191 bytes, SHA-256
`796c67d464c11c936257fd3df0e0524b1ad179fdc93336b4c3da97c00bd3488e`. Signed file `Run-the-County-1.8.95-dev-62.apk` 413,655,533 bytes, SHA-256
`7de66e96c9e5bf494c98091351c52d29ad8b9504e7d3fe01167acd5cc3ff1428`, same certificate as every earlier dev build, contents identical to the unsigned file.

## What changed

**Frame rate**

- **No heat limiter** (`src/fps62.js`). The game no longer lowers its own frame rate or sharpness when the phone reports it is warm. The player picks the
  frame rate in Settings: 60, up to 120, or 30 to save battery. The phone's own protection is part of Android and no app can switch it off.
- **Shorter picture chain** (`src/pass62.js`). About 16 steps a frame instead of 26: a new glow in 6 small steps instead of 12, smaller formats for the helper
  pictures, no unused depth buffers, and the sky picture refreshed a quarter of one side per frame.
- **Packed pictures** (`src/astc62.js`). Large colour pictures (house fronts, cars, signs) are packed by the graphics chip itself to a quarter of their size,
  a small piece at a time while playing. Before that the chip has to pass a small test. If it fails, or does not support the format, nothing is packed.
- **Rewritten wall, road and ground shaders** (`src/gpu62.js`): the same look with far fewer texture reads.
- **Less work for the processor** (`src/cpu62.js`): things that have not changed are not looked at again each frame, uploads are about 60 KB a frame instead
  of 800 KB, and heavy jobs take turns.

- **Memory is given back** (`src/mem62.js`). The renderer kept a record of every house, road and car it had ever drawn, and with it all their data, so each
  race or trip across the map cost about 140 MB that never came back. What has left the scene and has not been drawn for a while is now released. Quay walls
  in the cities were also built a second time whenever a street changed to its close-up version. The same code is in 1.8.94.

**Light and look**

- **Day** (`patches/99_zzz_light62.py`): lower exposure and a stronger sun. The sky is blue and stone, brick and grass keep their colour instead of washing out.
- **Night**: cool moonlight and a glow of the town under cloud. Streets outside the lamps were nearly black before.
- When the clock jumps (sleeping, a race at another hour) the sky and its light on the buildings follow at once
  (`patches/99_zzz_sky62.py`). Before, daylight could stay on a night street for 8 seconds, or for a whole race.
- Headlights of several cars on the same piece of road no longer add up to white. Finer cracks in the tarmac.
- Puddles and wet walls in the rain.

**Racing** (`src/race62.js`)

- Nine new events: Grand Prix circuits in London, Manchester, Liverpool and Bristol, and five sprints between landmarks.
- Barriers with hoardings all the way round the circuits, crowds, flags, bunting, grid boxes and kerbs.
- The Manchester, Liverpool and Bristol circuits were laid out without hairpins, so cars no longer pile up in a bend the width of a street.
- Barriers stand further out on the outside of sharp bends, so there is room to run wide.
- On a bridge the cars are put on the bridge. One car on a grid used to start on the river bank below it.
- Sprints have about 60 m of road behind the finish, and rivals who are home park at the sides instead of on the line. On circuits they drive on slowly.
- Rivals that get stuck free themselves.
- Speed and boost effects are drawn by the graphics chip instead of the page.

## Tested

All in a test browser on a computer with a software graphics driver, **not on a phone**. Real frame rates on a phone are not known.

| Check | Result |
|---|---|
| Work for the processor per frame, 1.8.94 → 1.8.95, same computer (median) | Reading 15.4 → 12.4 ms, Manchester 16.7 → 13.2 ms, London 15.9 → 12.9 ms |
| Time to load a new place, 1.8.94 → 1.8.95 | Reading 18.2 → 11.1 s, Manchester 9.9 → 5.7 s, London 4.7 → 4.6 s |
| Drawing steps outside the scene itself | 26 → about 16 a frame |
| Ride through streets not loaded before | frames over 16.7 ms: 175 → 76 |
| Low, Medium, Balanced and High; older WebGL2 graphics | all draw, 0 shaders refused |
| Things frozen or in the wrong place: town, driving, race, rain, snow, shooting, two zombie modes, Night Bus | none |
| Packed pictures | blocks written by the graphics chip read back correctly by two independent decoders (38 to 60 dB). The test browser cannot show this format, so the self-test switched it off there. **On a phone this is untested**; the self-test decides |
| Day, sunset, night, rain, snow, fog, overcast | looked at in pictures |
| Clock jump from 13:00 to 22:00 | light on the buildings is the true night value within 10 frames |
| Full races against five rivals: four circuits and five sprints, seven of the nine on the last route and grid build, the Bristol circuit and the Manchester sprint again on the final code | every race ran to its end; 3 of the 45 rivals got stuck for a few seconds and freed themselves |
| Gaps in the barriers (junctions the course itself crosses, or no room beside a house) | Bristol 0, Liverpool 0, Manchester 1, London 2 |
| Free width between the barriers | at least 8.5 m everywhere |
| Starting a sprint 30 to 45 seconds after everyone else | Liverpool and Reading: finished, the others were parked at the sides behind the line. In Bristol the rough test driver got stuck in a bend and did not get that far |
| Script memory after eight short races in four cities, after a forced clean-up | before the fix 1,815 MB and 140 MB more with every race; now 770 to 835 MB and level. Graphics memory levels off at about 1.3 GB, counted before packing |
| London, Liverpool and London again with real drawing, after the memory fix | nothing missing, 0 errors |
| Eight regression suites | all pass. In two of them the check of the old heat limiter was replaced by one that there is no limiter |
| First start from the packed files, no settings given | menu, WebGPU, High, 0 shaders refused; WebGL2 also starts without errors |
| A save from 1.8.90, opened from the packed files | same money and place |

## Rebuilding

1. `build54.py` with the extracted 1.8.86 `assets/www`, onto a tree that holds the files of 1.8.94.
2. Copy `www/` from this folder over it.
3. `pack54.py ORIGINAL.apk TREE OUT-unsigned.apk 1.8.95 10902`, then sign with `Sign54.java`. The key is not in this repository.
