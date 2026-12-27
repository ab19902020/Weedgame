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

Players' saves are not changed.

Folders: `src/` new parts of the game, `patches/` changes to older code (they run in the order of their names), `tools/` scripts that made the models, textures and voices, `tests/` checks and photo scripts.
