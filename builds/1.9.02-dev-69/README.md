# 1.9.02 dev-69

What is new since 1.9.01:

- **Your own character from a photo, at the start screen.** Title screen → *Your character*: take or choose a photo, turn the head, set skin, hair and build, save. The face, hair and hat are then used for the main character, and if you like also for people in the street. The photo stays on the device. The idea comes from Photohuman (MIT licence); the maker itself is in `game/www/maker`. The first use needs the internet once, for large files that are kept on the device afterwards. `src/faces92.js`.
- **Clothes** with folds, seams and prints, hats that sit on every head, chains and pouches in front only. `src/cloth92.js`, `src/hats92.js`, `src/gear92.js`.
- **Cars.** Every car made in code has a new body, glass, lamps and mirrors that grow out of the door. The fire engine is new; the cash van has fitted windows. `src/cars92.js`, `tools/fire92`.
- **Alloy wheels and brakes.** Real spokes with machined faces, bolts, drilled discs and coloured calipers; vans and emergency vehicles on steel wheels. `src/alloy92.js`.
- **Body kits** are measured on each car's own body, with a lip, skirts, arches, diffuser and spoiler that follow its lines. `src/kits92.js`.
- **Races** (streets, circuits, Formula One, karts, motocross, drones): slipstream, overtakes, near misses, drifts and clean runs score points, fill the nitro and pay a bonus; a perfect start on the lights; kart power-ups (can be switched off in the settings); rings and a loan drone for drone races. Narrow start grids are staggered. `src/fun92.js`.
- **Every mini-game** has bronze, silver and gold medals with prize money, a best score, a daily challenge and a quick start: phone → *Medals*. New: skate session with letters to collect, landing target for the parachute. `src/medals92.js`.
- **Gunshot wounds** sit on the body where the shot went in; heavy weapons take heads and limbs off with a real stump. The floating smear is gone. `src/wound92.js`.
- **Dual carriageways** in the cities have clean central strips.

Frame cost against 1.9.00, both parked at the same place at the same drawing scale and drawn in turns by a software renderer: about 11 % less in Soho, 8 % less in Manchester (one round), 13 % less in a street of houses in Reading, 11 % less on a race grid. Not measured on a phone.

Tested in a browser (WebGPU high; WebGL2 low for the start screen, the photo character and a race start): eight regression suites, 21 server tests, controller layouts, start-up, site check, sounds, shop rooms, world audit. Medals were handed out by the real ending of eighteen mini-games.

Not tested: a real phone, a real controller, the medals page with a controller, kart power-ups with a controller, races with friends in this version, and the medal at the end of surfing, fishing, the rolling kilometre, the bank robbery and pool.

Installer: version code 10909. The signed `Run-the-County-1.9.02-dev-69.apk` has 418,595,227 bytes, SHA-256 `398c7fc1657e3b143f16a38d280ee286d4475025460ce4424505869d27ee5762`. Players' saves are kept; medals are stored beside the old records.

Folders: `src/` new parts of the game, `patches/` changes to older code (they run in the order of their names; the ones of this version are `99_…_zx….py`), `tools/` scripts that made the models, textures and voices, `tests/` checks and photo scripts.
