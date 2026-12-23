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

## What is built (1.8.89 dev-56)

| | Liverpool | Manchester |
|---|---|---|
| Island | on the sea at about (-10200, -12500) | at about (-2100, -13900) |
| Hand-made landmarks | Liver, Cunard and Port of Liverpool buildings, St Nicholas, Town Hall, Albert Dock and its warehouses, museum, arena, wheel, St George's Hall, William Brown Street, Lime Street, radio tower, St Luke's, both cathedrals, Stanley Dock warehouse, Titanic hotel, Anfield, the new dock stadium | Town Hall, Central Library, Midland, Beetham Tower, Deansgate Square, Viadux, City Tower, Manchester Central, Royal Exchange, John Rylands, Corn Exchange, Cathedral, Urbis, Victoria, CIS Tower, Angel Square, Justice Centre, Kimpton clock tower, Mayfield sheds, Etihad campus, Co-op Live, Old Trafford, the Lowry |
| Water | docks with stone quay walls, the river wall | the Irwell and the canals with stone banks |
| Look | pale, slightly warm paving; stone and buff brick on the waterfront | cool grey paving; dark red brick |

- **Bridges:** Mersey Bridge (county to Liverpool, 4.2 km, cable-stayed), East Lancs Bridge (Liverpool to Manchester, 1.9 km, steel arch),
  Cheshire Bridge (Manchester to the county, 6.0 km, suspension). They are part of the road network, so traffic and the sat-nav use them.
- **Airports:** one on each island, with check-in desks. Flights: Liverpool to Manchester £49, either city to Loddon Vale £39, from Loddon
  Vale £59.
- **Skyline:** each city's `far.json` holds its ground on a 96 m grid and its larger buildings as blocks. They show wherever the real
  streets are not loaded.

### Where things are

| Step | File |
|---|---|
| Shape of an island, heights, streets, tiles | `tools/pipeline/cities/`, `tools/pipeline/build_world.py` |
| Joining the cities to the county's world | `tools/world/merge_city.py` |
| Landmarks, quays, skyline | `builds/1.8.89-dev-56/src/city*56.js` |
| Bridges and airports | `builds/1.8.89-dev-56/src/cityBridges56.js`, `cityAirport56.js` |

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
4. Every city's roads are still in one network file that loads at the start. This is fine for two cities; more need loading per island.

Shop names follow `BRAND-PARODY.md`. Map data (c) OpenStreetMap contributors, ODbL. Building heights (c) Overture Maps Foundation and
Microsoft, ODbL. Ground heights (c) Environment Agency, OGL v3, through the open terrain tiles on AWS.
