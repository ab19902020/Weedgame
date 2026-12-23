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
survey (`tools/pipeline/lidar_buildings.py`). That service was refusing requests on the day of this check, so its cover of the city
centres is **not confirmed**. The faces of the landmarks have to be modelled by hand.

## Size

- Map data is about 0.33 MB per square km in Reading centre, so a 10 square km island is about 3 to 4 MB before landmarks.
- Tile numbers allow about 51 km each way from the centre of the map.
- `network.bin` (76,001 road pieces) loads in one go at the start. Before several cities go in, roads must load per island.

## Order of work

1. Make the map builder place a city at a chosen spot in the sea, with a shore, and load its roads only when the player is near.
2. Liverpool: ground, streets, buildings and docks; then the landmarks; then the city's own materials, signs and street furniture.
3. A bridge from the present coast and the airport, with flights between airports.
4. Test on a phone and settle the detail level. Then repeat for the other cities, one at a time.

Shop names follow `BRAND-PARODY.md`. Map data (c) OpenStreetMap contributors, ODbL; height data (c) Environment Agency, OGL v3.
