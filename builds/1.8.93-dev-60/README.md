# Run the County 1.8.93 dev-60

A repair of 1.8.92: in Night Bus at High quality the zombies, their floor shadows, the blood on floors and walls, and the smoke and
sparks were never drawn. Built from the 1.8.86 dev-53 release by `build54.py`, which applies everything in `patches/`. It installs over 1.8.92 dev-59
and keeps the save. Unchanged and not copied again: `www` (sounds, models,
pictures), `citydata`, `tools`, `opus58.sh` and `Sign54.java`, all in `builds/1.8.92-dev-59/`.

Installer: package `uk.greencounty.county1812`, version code 10900. Unsigned file: 418,308,445 bytes, SHA-256
`78a9c0995ed6cbbbc70a37d3742b8848a59bd553595c277dc759597afc1bb80e`. Signed file `Run-the-County-1.8.93-dev-60.apk`: 419,141,534 bytes, SHA-256
`045b24f8812fd9a7669bc8d018d6f90abea2aae4c71076d06fab101cfc6c237a`, same certificate as every earlier version.

## What was wrong

At High quality the game draws several layers at once: the colour, the direction each surface faces, and how shiny it is. The materials made
for the zombie games filled in the colour only. WebGPU, which phones use, refuses such a shader outright, so the thing is simply never
drawn, while everything else about it carries on. WebGL2, the older route, refuses the same draws. The earlier tests of
Night Bus ran at Medium, where only the colour is drawn and this does not happen, so they did not catch it.

## What changed

- **Every solid material now fills in every layer** (`patches/99_zz_layers.py`). It is done once, in the renderer, so no later material can
  be caught by it. See-through ones leave the other layers as they were. This holds on both WebGPU and WebGL2.
- **Night Bus and Blackmoor Works wait for their shaders.** Shaders are built in the background and a thing is not drawn until its own is
  ready. The loading screen now waits for them (45 seconds at most), so nobody is attacked by something that is still being built. The first-person hands are loaded before that too.
- **The street outbreak builds its zombies' shaders ahead of time**, before the first one walks up.
- **If a phone refuses three shaders within ten seconds**, the game changes to WebGL2, as it already did for other WebGPU errors.

## Tested

All in a test browser on a computer with a software graphics driver, **not on a phone**.

| Check | Result |
|---|---|
| 1.8.92, WebGPU, High, Bristol and Manchester | 7 shaders refused, no zombies: the reported fault |
| 1.8.93, WebGPU, High, same places | 0 refused, all eight kinds of zombie visible |
| 1.8.93, WebGPU, High, a real round in Liverpool with reflections | zombies walk in and are visible, 514 shaders, 0 refused |
| 1.8.93, WebGPU, High: town, explosions, weapons in hand, Blackmoor Works | 779 shaders, 0 refused |
| 1.8.93, WebGPU, High: Night Bus in Reading and London, street outbreak | 0 refused (before the last change to see-through effects) |
| 1.8.93, WebGPU, Medium, Bristol | 0 refused, all eight kinds visible |
| 1.8.93, WebGL2, High, Manchester | 0 refused draws, all eight kinds visible |
| Eight regression suites | all pass |
| A save from 1.8.90 | opens with the same money and place (before the last change to see-through effects) |

Frame rate could not be measured in this browser.

## Test tools

`tests/gpu.sh` starts Night Bus on real WebGPU in the test browser, with only the features a phone has. `tests/zone.sh` puts one of each
zombie in a row and takes a picture. `tests/gaud.sh` goes through the modes and lists every shader that is refused.
