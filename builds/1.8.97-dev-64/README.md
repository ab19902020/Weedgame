# Run the County 1.8.97 dev-64

Everybody who shoots now really holds the gun, moves like it matters and reloads. It installs over any earlier dev build and keeps the save.
The complete game of this version is in `game/www`. `game/build.sh` builds its code from `game/base` and the `patches/` and `src/` here.

Installer: package `uk.greencounty.county1812`, version code 10904. Unsigned file 414,690,137 bytes, SHA-256
`0942af258d54d851516c3be44928646a1ed2a99b350d9089130b63190c209634`. Every file in it was compared with `game/www`: identical (only `characters/soldier.glb`, which the game no longer
uses, is left out). Signed with the usual certificate: 415,532,262 bytes, SHA-256 `00752e5e93a166d7f4ea9337b7b273fb78f825013a879fa3128838e65a45b25d`.

## What changed

**Guns in hands** (`src/arms66.js`)

- Police, gang members, bank guards, the guards at the container yards, the players in the plane drop and on Shipment, and people in the outbreak all have a real gun model in closed hands.
- **Every shot starts at the muzzle that is drawn on the screen**, with flash and casing, and only when the barrel points at the target.
- Officers carry a pistol or a carbine. At wanted level 3 they raise a taser.

**Tactics**

- Shooters strafe, back off when you come close, keep some distance to each other, go behind cover, kneel, and lower the gun while they run.
- **Reloading is real**: a magazine has a number of rounds. When it is empty they duck or step aside, take the old magazine out, put a new one in (shotguns shell by shell) and only then shoot again.

**Open-world zombies**

- An officer who is killed drops the gun with the rounds that were left.
- **People nearby who have the nerve run to it, pick it up and defend themselves**, back away while shooting, and drop it when it is empty. At most seven at a time. You can still take the gun yourself.
- They run clear of a burning car, and police rounds no longer damage police cars (officers take cover behind them).
- 42 new shouted lines for them in five accents (`tools/audio/scripts/street_armed66.py`).

## Checked

In a browser with a software graphics card, the game running at its own speed:

| Test | Shots | Result |
|---|---|---|
| Police chase, level 5 (45 s) | 238 | none away from a gun; side steps, cover, crouching, reloads |
| Outbreak in the open world (110 s, officers killed) | 30 | one person picked up a carbine, fired 7 rounds and backed off 11 m; two did in an earlier run |
| Gang house / bank guard | 35 / 35 | reloads, side steps, stay inside the walls |
| Yard guards | 261 | all from the muzzle, 7 magazine changes |
| Plane drop / Shipment | 97 / 134 | all from the muzzle, 5 and 8 magazine changes; barrel within 10 degrees of the target |
| Police car set on fire beside two officers | - | both ran 12 to 15 m clear and lived |

- Eight people with guns cost no measurable time per frame (1.0 ms for 90 people with or without).
- Online with two pretend friends: a shootout run by a friend and a plane drop, no errors.
- All 49 text screens, the eight older test suites, the 21 server tests. Without internet: a race, plane drop, Shipment, four zombie games and saving.

Not tested: a real phone, real friends on real phones, long play. In the chase test the first police cars took about a minute to arrive at one spot; the code that sends them was not changed in this version.

## For the next helper

- `arm66(p, key, options)` gives a person a gun, `off66(p)` takes it away, `aim66` points it, `shot66` fires one round, `load66` starts a reload, `drop66` puts it on the ground.
- Players and guards that use the soldier skeleton (plane drop, Shipment, yards) go through `pre66` / `sol66` / `ok66` / `fire66`.
- `fist66` makes a closed copy of the detailed characters' hands; `fing66` and `open66` swap it in and out.
- Tests are in `tests/`: `l66.js` (police chase), `o66.js` (outbreak), `h66.js` (gang house), `bank66.js`, `yard66.js`, `ship66.js`, `drop66.js`.
