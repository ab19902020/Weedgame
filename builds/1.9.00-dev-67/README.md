# 1.9.00 dev-67

What is new since 1.8.99:

- **Buildings.** Fronts with real depth: window reveals, sills, lintels, mouldings, string courses, cornices, pipes, meter boxes, door surrounds. New photographed wall, roof and ground textures (Poly Haven, CC0), aged and stained, and smooth plaster where a house is plastered. Homes, city streets, far-off blocks and roofs all changed. Planted troughs and hanging baskets in front of shops. The big shop hall was rebuilt.
- **Burning buildings.** Real flames in the windows, one window after the other, which burn out and go black. The fire stays in its own building. `patches/99_…_zfire88.py`.
- **Animals.** All animals were modelled again: dogs in several breeds, cats, cows, sheep, horses, roe deer, muntjacs, foxes, badgers, squirrels, rabbits, hares, hedgehogs, rats, mice, bats, seals and birds, with fur, many coats, better walking, grazing, sitting, sleeping and flying.
- **A living world.** Something is always going on without the player. Police chases on foot and by car, drivers pulled over, people stopped and searched, two drivers squaring up, fights that the police break up; and daft things: conga lines, flash mobs, a hat in the wind, sprint bets, street preachers, couples' tiffs, people who trip. `src/life86.js`, `src/fun86.js`, `src/street58.js`.
- **Car service on the phone** ("My cars"). Any car you own can be brought to you by a driver, or sent home from the street. `src/cars88.js`.
- **Traffic** no longer jams at busy junctions (`patches/99_…_zzflow88.py`).
- **Zombie dogs.** When the owner is bitten the dog waits by the body. Then it turns as well, runs, leaps and bites. `src/zdog88.js`.
- **Panic when the dead come to the open world.** Everybody reacts in their own way: they run, zigzag, freeze, pray, film, preach, laugh and dance, fight each other, loot shops, fight back with bare hands, jump into cars, or keep their wits and hold a door open for others. Cars race off, crash and are left behind. 81 new lines and 22 screams. `src/panic88.js`.
- **Weather.** Rain and closed cloud have a grey sky (it was blue), wet roads look like water, and days with rain are light enough to see. No more dark bars in heavy rain at high quality. The sky is fresh at once after a long journey. `patches/99_…_rain88.py`.
- Police cars and ambulances repainted. The open-top Range Roamer has its roof again.

- **Controller.** Everything in the game can be done on a pad, and the pad does not have to be a DualShock. `src/pad89.js`, `patches/99_…_zpad89.py`.
  - **Share (View, −) changes the camera** on foot, in cars, in races, on bikes, boats and boards, in planes, with the drone and in football. It used to sit only on the touchpad click, which Android does not pass on as a button and which other pads do not have.
  - **Hold Share: a list of everything that can be done right now**, with the controls of what you are doing beside it.
  - Options: pause. Hold Options, D-pad ← on foot, D-pad ↓ or the touchpad: the map. D-pad ↑: phone (med kit in the plane drop), D-pad →: sets off a sticky charge. □ at a pump: fuel.
  - Circle goes back in every window. Shop counters, banks, robberies and the doctor work on the pad (they did not at all). Sliders, and an on-screen keyboard for names and room codes.
  - Settings, "Controller: buttons, names and set-up": a tester, names for PlayStation, Xbox and Nintendo pads, swapped sticks or triggers, every button can act as another, and a set-up for pads nobody knows. Kept in the new key `rtc.pads89`.
  - Tests: `tests/pad89.cjs` (node, layouts and changes), `tests/padtitle.cjs` (from the title into the game with only a pad), `tests/pad89a…m.js`, `tests/padrun.js`, `tests/padextra.js` (in the running game).

Tested with a pretend controller in a browser, not with a real one on a phone.

Frame cost against 1.8.99, both parked in the same Soho street and drawn in turns by a software renderer: about 9 % more (best of several rounds, which differ by up to 15 % among themselves). Not measured on a phone.

APK: 419,172,313 bytes, SHA-256 `472855ec4f4b2442108e9ed0bbff6d96c0ef043498e3c472dc0f19044180b24a`. `worker.js` is now packed compressed, like `app.js`.

Installer: version code 10907, signed with the same certificate as before (SHA-256 `f8af2119767ecdcdd7f8c0389fcbae7872707367b5a78c5bdb5284e7ef59e756`), so it installs over the older versions as an update and the save stays.

Players' saves are not changed.

Folders: `src/` new parts of the game, `patches/` changes to older code (they run in the order of their names), `tools/` scripts that made the models, textures and voices, `tests/` checks and photo scripts.
