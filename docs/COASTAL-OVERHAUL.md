# Run the County coastal overhaul

All eight resorts and eight named beaches have a two-way driving route from central Reading. Each beach has a pedestrian link from its road approach. The planner follows surveyed road exits where available. A shelf-following route around the Theale headlands reaches West Bay Terrace and Sunset Cove without sending drivers onto an isolated road network. The game exposes per-destination results in `GC.net.coastAccess`.

Roads use the same graded profile for their mapped centreline, asphalt and terrain. The road-grade limit is 14 percent and the footpath limit is 25 percent. The planner checks river mouths, resort footprints and road width. Turning heads need a dry, clear footprint. The terrain atlas distinguishes sandy beaches, shingle and exposed cliffs while preserving the gameplay landcover. Offshore swell changes height in the shallows and leaves foam along local depth contours.

Run `node tools/test/coast-audit.mjs` after installing dependencies to check the shipped map, both driving directions, beach footpaths, grades and mapped building clearance. The automated checks cover source geometry and routing. Device driving and frame-rate measurements remain outstanding.
