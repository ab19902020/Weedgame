# 1.9.01 dev-68

What is new since 1.9.00:

- **Graffiti on bridges, viaducts and along the railway, in every city and at home.** Bridge ends, piers, the outsides of bridges and the walls beside the line carry tags, throw-ups, lettered pieces, characters and stencils. Every piece is cut out along its own outline, takes its size from the wall it is on, and differs from every other one. No more pictures on square blocks. `src/art76.js`, `src/streetArt58.js`, `src/rail90.js`.
- **Railway lines.** Real track beds: stones browned by iron, concrete or timber sleepers with clips, shade under the rails, brick or concrete walls beside the line, relay boxes, cable troughs, speed boards. `src/rails90.js`, `src/track90.js`.
- **Bridges** in riveted steel, cast concrete panels or brick with stone bands. Trees and bushes no longer grow up through them.
- **Roads** have two wheel tracks and a line of oil in every lane, and more repairs. In the cities the paving now reaches the walls of the buildings; it used to stop at a wavy edge of tarmac.
- **Gardens.** Leafy bushes in place of the green plastic balls (20 triangles each, not 284), and hedges with leaves and a dark core. `src/leaf91.js`.
- **Shop names.** 280 more chains of the new cities have a made-up name (`src/brands91.txt`). Every shop keeps its trade, room and goods.
- **Frame rate.**
  - The light of the sky is read from a small sheet that is drawn once, no longer worked out for every pixel (`src/sky90.js`).
  - Landmarks, sea, skyline, parked cars and plants are drawn as finely as their size on the screen needs (`src/lod90.js`, `src/sea90.js`, `src/low90.js`, `src/cityFar56.js`, `src/green87.js`).

Frame cost against 1.9.00, both parked at the same place at the same drawing scale and drawn in turns by a software renderer (four rounds each): about 9 % less in Manchester, 12 % less in a street of houses in Reading, 8 % less in Soho (Soho measured before the new roads and bushes). Not measured on a phone.

Tested in a browser (WebGPU; WebGL2 only for starting up and one picture): eight regression suites, 21 server tests, controller layouts, start-up, site check, sounds, shop rooms, world audit. Not tested on a real phone or with a real controller.

Installer: version code 10908. Players' saves are not changed.

Folders: `src/` new parts of the game, `patches/` changes to older code (they run in the order of their names; the ones of this version are `99_…_zrail90.py`, `99_…_zsea90.py` and `99_…_zwgreen91.py`), `tools/` scripts that made the models, textures and voices, `tests/` checks and photo scripts.
