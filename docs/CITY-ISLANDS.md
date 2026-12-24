# City islands: plan

Each city centre is built from its real map as a separate island in the sea north of the present coast. The islands are joined by road
bridges, and each has an airport. `city-islands/liverpool-island-sketch.png` shows the first one: its streets, docks and buildings are
real, and the island edge, airport and bridge are drawn in.

## What the free map holds (OpenStreetMap, December 2026, a box of about 3 by 3 km round each centre)

| City | Buildings | Shops, pubs and food places | Landmarks and public art | Murals and graffiti mapped |
|---|---|---|---|---|
| Liverpool | 4,841 | 1,350 | 202 | 1 |
| Manchester | 6,854 | 2,279 | 135 | 6 |
| Newcastle | 3,118 | 1,443 | 219 | 5 |
| Nottingham | 14,769 | 1,805 | 206 | 9 |
| Birmingham | 4,705 | 1,981 | 499 | 18 |
| Bristol | 15,795 | 2,184 | 432 | 61 |
| London (West End to Tower) | 13,089 | 8,164 | 1,349 | 16 |
| Leeds | 4,661 | 1,884 | 131 | 5 |

The London box is wider than the others (about 5 by 3 km).

The map gives outlines, streets and names. It rarely gives height or material, so roof heights come from the Environment Agency's laser
survey (`tools/pipeline/lidar_buildings.py`) where it answers, from Overture's building footprints (which carry Microsoft's height
estimates), and from the number of floors on the map. The faces of the landmarks are modelled by hand.

## Size

- Map data is about 0.33 MB per square km in Reading centre, so a 10 square km island is about 3 to 4 MB before landmarks.
- Tile numbers allow about 51 km each way from the centre of the map.
- `network.bin` (76,001 road pieces) loads in one go at the start. Before several cities go in, roads must load per island.

## What is built

Four city islands lie north of the county, with London in the middle of the map.

| | London | Bristol | Liverpool | Manchester |
|---|---|---|---|---|
| Centre of the island (game metres) | about (-3800, -9800) | about (-12600, -5200) | about (-11500, -10900) | about (-2100, -15400) |
| Real area | Kensington and Hyde Park to Canary Wharf and the O2, King's Cross to Battersea | Clifton and the gorge to Temple Meads, Stokes Croft to the harbour | the docks and centre to Anfield | centre to the Etihad campus |
| Look | white stucco, Portland stone, London stock brick with mansard roofs; glass towers in the City and Canary Wharf | painted terraces, Bath stone, street art on walls and shutters | pale stone and buff brick, docks | dark red brick, cool grey paving, canals |

**London's landmarks**, on their real outlines and heights: the Palace of Westminster and Big Ben, Westminster Abbey, Buckingham Palace and the
Victoria Memorial, St Paul's, Tower Bridge, the Tower of London, London Bridge, the Monument, the Shard, the Gherkin, the Walkie-Talkie, Lloyd's,
the other City towers, the Globe, Tate Modern, City Hall, HMS Belfast, the London Eye, the Royal Festival Hall, the South Bank theatres, Nelson's Column, the
National Gallery, Admiralty Arch, Downing Street, Piccadilly Circus, the BT Tower, the British Museum, the Bank of England, the Royal Exchange, Harrods, Selfridges, Wellington Arch, Marble Arch, the Royal Albert Hall,
the V&A, the Natural History Museum, Battersea Power Station, the MI6 building, the Barbican, the Old Bailey, King's Cross, St Pancras and the Midland Grand,
Paddington, Canada Square and its neighbours, Newfoundland and the O2.

**Bristol's**: the Clifton Suspension Bridge over the gorge, the Observatory, the Cathedral, the Wills Memorial Building, Cabot Tower, Temple Meads, St Mary Redcliffe,
the SS Great Britain, the harbour with its cranes and sheds, and the painted houses above it.

**Liverpool's and Manchester's** are as they were in 1.8.89: see the landmark files.

### Bridges

Every road bridge ends on a real road at both ends, and is part of the road network, so traffic and the sat-nav use it.

| Bridge | From | To | Kind |
|---|---|---|---|
| Thames Gateway Bridge | county, Bath Road | London | cable-stayed |
| Wandsworth Bridge | county | London, Wandsworth | beam |
| Queen Elizabeth Bridge | county, A308 | London, east side | cable-stayed, two decks |
| Westway Bridge | Liverpool | London, Westway | arch |
| Great North Bridge | London | Manchester | suspension |
| M32 Bridge | county, A4074 | Bristol, M32 | beam |
| Portman Bridge | county, Portman Road | Bristol | arch |
| M4 Bridge | county, M4 | Bristol | beam |
| Severn Bridge | Liverpool | Bristol | suspension |
| East Lancs Bridge | Liverpool | Manchester | arch |
| Blackwall Bridge | Isle of Dogs | Greenwich peninsula | arch |

Footbridges, where the islands come close: Thames Path (county to London), Purley (county to Bristol), Kensington (Liverpool to London), King's Cross
(London to Manchester) and Quayside (Liverpool to Bristol). None is steeper than about 1 in 11. London's own Thames bridges are separate.

### Airports and skyline

- One airport on each island, with check-in desks: £49 between cities, £39 to Loddon Vale, £59 from it.
- Each city's `far.json` holds its ground on a 96 m grid and its larger buildings as blocks. They show wherever the real streets are not loaded, and
  are drawn in pieces about 3 km across, so what is behind the camera costs nothing.

### Buildings: how they are kept right and cheap

- `99_level.py` keeps floors, doors, windows, awnings and signs clear of the ground; nothing hangs lower than 2.08 m over a pavement.
- `99_windows.py` draws the windows above the ground floor on the wall itself (part 31): a whole run of bays and storeys is one flat piece, and the shader sets out
  the openings, frames, bars, sills and stone surrounds. The Regent Street block went from 289,000 triangles to 90,000 close to, and 73,000 to 12,000 further off.
- `99_kerbs.py` stores how far each 2 m square is from the nearest road or path edge, so kerbs, pavements and paths have straight, exact edges.
- `tools/world/roadground.py` lists roads that stand off the ground, and the checker (`baudit.cjs`) measures every building against the ground under it.

### Where things are

| Step | File |
|---|---|
| Shape of an island, heights, streets, tiles | `tools/pipeline/cities/`, `tools/pipeline/build_world.py` |
| Joining the cities to the county's world | `tools/world/merge_city.py` |
| Landmarks, quays, skyline | `builds/1.8.91-dev-58/src/city*56.js`, `cityLondon57.js`, `river57.js`, `streetArt58.js` |
| Bridges and airports | `builds/1.8.91-dev-58/src/cityBridges56.js`, `cityAirport56.js` |

### How a city's roads get their heights

`settle`, `nudge` and `agree` in `tools/pipeline/cities/cityhooks.py` do it once, when the city is built, and the game leaves those heights
alone (`Pht` in `app.js` skips the road numbers listed under `cities` in the world's `manifest.json`):

1. Streets follow the smoothed ground, no steeper than about 1 in 7; holes beside canals and docks are filled.
2. A bridge runs straight between the points where it leaves the ground. Whatever passes under keeps 5.3 m (roads), 6.1 m (railways).
3. What lifts a bridge eases off along the roads that meet it.
4. Where two roads' lanes overlap, the lesser takes the greater's height, or moves clear if it runs along under a deck.
5. Tram rails take the height of the street they run in.

`citydata/lifts.py` lists the most raised and steepest streets of a built city, `citydata/spot.py` prints every road round a point, and
`citydata/final.py` checks that the game's heights match the builder's.

### Adding the next city

1. Give it an anchor and an island outline in `tools/pipeline/cities/`, build it, and check it with `ctiles.cjs`.
2. Model its landmarks in a new `city<Name>56.js`, using the shapes in `cityKit56.js`.
3. Add a bridge to `BR56` and an airport to `AIR56`.
4. Every city's roads are still in one network file that loads at the start. It is 186,583 road pieces with four cities; measure the load time before adding a fifth.

Shop names follow `BRAND-PARODY.md`. Map data (c) OpenStreetMap contributors, ODbL. Building heights (c) Overture Maps Foundation and
Microsoft, ODbL. Ground heights (c) Environment Agency, OGL v3, through the open terrain tiles on AWS.
