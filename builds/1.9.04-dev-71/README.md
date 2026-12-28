# 1.9.04 dev-71

**He wears the outfit he has on, whatever he is doing.** Until now the arms in first person were one fixed red jacket, the two-wheelers and karts had no arms at all, and a kart or racing car had a stranger in a race suit in it.

- **Arms in first person** (`src/arms93.js`): sleeves of every top and every ready-made outfit, with its own colours, pattern, stripes, cuffs, cloth and thickness (puffer, hoodie, suit, tracksuit ...), gloves where the outfit has them, the watch on the wrist with the game's own time, and his own skin colour, also that of a character made from a photo. Guns, knives, fists and throws, shooting out of a car, steering wheels and handlebars all use the same pair. The pictures are painted in the game when the outfit changes, in small slices, so no files were added.
- **Two-wheelers** (`src/ride93.js`): in first person the view is now over the handlebars with both hands on the grips (bicycle, BMX, e-bike, e-scooter, moped, motorbikes, dirt bikes). From outside the hands close round the grips of each model.
- **Karts and Formula One**: his own body in his own clothes sits in the seat (with a helmet) and holds the wheel; in the kart his arms are also there in first person.
- **Cars**: from outside he is seen behind the glass of the car he drives, in his outfit, with his hands on the wheel. Buses, lorries and vans with a high cab keep their dark glass.
- **Bought car models** (`tools/tools93/`): 15 of them had their steering wheel on the left. Wheel, column and dials are turned to the driver's side in the model files (and in the cars that borrow those bodies), he and the traffic's drivers sit at that wheel, and our own extra wheel, chairs and dashboard block stay out of these cars. Cars whose model is empty inside have a shaped dashboard with a hood over the dials.
- He sits upright at the wheel (the sitting animation was made for benches and tipped him forward after a second). Sports bikes: hands on their low bars. The e-scooter has a taller stem.
- The big SUV's mirrors and wipers no longer have ragged holes; the Renegade's windscreen has no grey patch.
- **Formula One cars**: one helmet instead of two above each other (also on the rivals), one pair of wing mirrors instead of two, and nobody in the seat of a car that is parked. Parked karts are empty too.
- **After walking in first person** his body used to stay hidden when he got on a bike, into a kart or onto a skateboard, and a grey stand-in rode for him. It is his own body now, on every graphics setting.
- **Friends online** sit in their cars and karts the same way, in what they wear.

Installer: version code 10911. Players' saves are kept; nothing in them was renamed.

Signed APK: `Run-the-County-1.9.04-dev-71.apk`, 418,599,327 bytes, SHA-256 `95c151514a2a50d8c880603ab77c1dcd07210999a661ba748fdadd3e9137eee3`, signed with the original certificate. The APK itself is not in the repository (GitHub takes no files this big).

Folders: `src/` new parts of the game, `patches/` changes to older code (they run in the order of their names), `shell/` the changed parts of the Android program (since 1.9.03), `tools/` scripts that made the models, textures and voices, `tests/` checks and photo scripts (`tests/ride93.js` every vehicle, `tests/fpw93.js` every outfit in first person).
