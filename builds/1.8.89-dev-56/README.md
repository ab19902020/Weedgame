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
- **Streets that drive properly.** Every street's height is settled once, with its bridges, railways, trams and canals, so flyovers clear
  what is under them, slip roads meet their motorway, tram rails lie level with the street and nothing is steeper than it should be.
- **Traffic all along the bridges.** Long roads now get cars over their whole length, not only near one end.
- **A skyline.** Each city can be seen across the water before its streets have loaded.
- **The map** shows both islands with street names and road numbers.
- Chain names in the cities are parodies, as in the rest of the game.

`docs/CITY-ISLANDS.md` explains how a city is made and how to add the next one.

## Tested

- All 948 city tiles build. Things drawn or solid in a city lane: under 90 small overlaps left (it began at 3,049), mostly 35 to 60 cm at a lane's edge.
- Every hand-made landmark checked against every lane (`tests/lmroad.sh`): nothing stands in a named street. One Angel Square leans over
  the edge of Dantzic Street about 4 m up, and four models brush an unnamed service lane.
- Against 1.8.88 in the same browser: the game is ready in 6.8 to 7.3 s (was 6.1 to 6.4 s) and holds 194 MB of memory (was 154 MB). Drawing a
  city centre takes 126 to 188 calls and 1.2 to 1.7 million triangles; Reading centre takes 147 and 1.1 million.
- Each bridge driven end to end in both directions at 80 mph: no bumps, no wrong heights. The barriers stop a car at 54 mph; people walk on the deck.
- The three flight routes flown. Buses and 60-odd vehicles moving in each centre.
- The eight regression suites give the same results as 1.8.88.

Still to do: a run on a real phone (only a software-drawn browser was available), and the last few lane-edge overlaps (Mancunian Way, Byrom Street).

## City data

`citydata/liverpool` and `citydata/manchester` hold the finished tiles, roads and map pictures that `tools/world/merge_city.py` joins to the
county's world. The raw sources (map extract, ground heights, footprints) are not kept here; `docs/SOURCES.md` lists them.

## Test tools

`tests/ctiles.cjs` builds every city tile as the game does; `tests/roads2.cjs` with `sumroads.cjs` looks for anything drawn or solid in a
city road; `tests/bdrive.js` drives a car over a bridge; `tests/bwall.js` checks the barriers, walking and traffic on one;
`tests/hi.sh` and `tests/street.sh` take pictures; `tests/loadt.cjs` and `tests/cost56.sh` measure loading, memory and drawing; `tests/fly.js` takes the flights; `tests/map56.js` draws the in-game map to a picture.
