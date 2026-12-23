# Run the County 1.8.89 dev-56

Liverpool and Manchester, each on its own island, joined to the county and to each other. Built from the 1.8.86 dev-53 release by
`build54.py`, which applies everything in `patches/` (all of 1.8.88 dev-55 plus the city patches). The world is the county's world
with the two cities merged in by `tools/world/merge_city.py`. The signed installer has not been made yet.

## New in this version

- **Liverpool.** The real streets, docks and buildings of the centre, with the Three Graces, Albert Dock, both cathedrals,
  St George's Hall, Lime Street, the radio tower, Anfield and more modelled by hand. Purple wheelie bins, teal buses.
- **Manchester.** The real streets, canals and the Irwell, with the Town Hall, Central Library, the cathedral, Deansgate Square,
  Manchester Central, the Corn Exchange, the Etihad, Old Trafford, the Lowry and more. Yellow buses, trams' rails set in the street.
- **Three road bridges**, part of the road network: county to Liverpool, Liverpool to Manchester, Manchester to the county.
- **An airport on each island**, with flights between the islands and Loddon Vale.
- **City buses** on real route numbers, and the X62 coach between the cities.
- **A skyline.** Each city can be seen across the water before its streets have loaded.
- **The map** shows both islands with street names and road numbers.
- Chain names in the cities are parodies, as in the rest of the game.

`docs/CITY-ISLANDS.md` explains how a city is made and how to add the next one.

## Test tools

`tests/ctiles.cjs` builds every city tile as the game does; `tests/roads2.cjs` with `sumroads.cjs` looks for anything drawn or solid in a
city road; `tests/bdrive.js` drives a car over a bridge; `tests/bwall.js` checks the barriers, walking and traffic on one;
`tests/fly.js` takes the flights; `tests/map56.js` draws the in-game map to a picture.
