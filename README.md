# Run the County

An open-world game for Android: Berkshire at full size, and London, Manchester, Liverpool and Bristol as islands with bridges and airports. Races, zombies, robberies, plane drops, football,
fishing, and now online with friends.

**Current version: 1.9.20 dev-87.**

[Open-world outbreak](builds/1.9.20-dev-87/) adds survival milestones, pile-ups, diversions, patrols and falling airliners.

[Street characters](builds/1.9.19-dev-86/) covers NPC appearance, movement, knockouts and officer reactions.

[NPC improvements](builds/1.9.18-dev-85/) cover passing, greetings, conversational gestures, crossings, foot pursuits and outbreak movement.

[Stability audit and recovery](builds/1.9.17-dev-84/) covers safe exits, free-roam recovery, saved games, traffic and police audio, football settings and repeated frame errors.

[Police pursuits and online playtest](builds/1.9.16-dev-83/) adds traffic recovery, faster dispatch, escape hints and multiplayer connection diagnostics.

[Portrait studio and full Android packaging](builds/1.9.15-dev-82/) adds facial sculpting, locs, twists, beard shaping and on-device photo alignment.

[Online Android preview, controls and build instructions](builds/1.9.14-dev-81/). Adds road and water championships, skate parks, civilian reactions, front kicks, stadiums and aircraft fires.

* **`game/`**: the complete current game, ready to run, with its build and picture tool. Start with `game/README.md`.
* `builds/1.9.12-dev-79/`: the dev-79 foundation (NPC facing & FPS overhaul, map/footpath/river audit, superbike & 360° drive-by upgrade, studio Fish Audio `s3-pro` cast voices & 1,565 custom names, non-scarred Character Creator studio, and River & Sea Boat/Jet Ski Racing). Older versions are beside it.
* `server/`: the server for playing with friends.
* `AGENTS.md`: the start page for AI helpers. `docs/chatgpt/SCREENS-TASKS.md`: the finished screen tasks for ChatGPT.
* `src/` and `www/` at the top of the repository are the **old 1.7.23 game**, kept as history. Everything below this line is about those older versions.

---

# Green County · Berkshire sandbox (v0.62.1)

A free-roam, 1:1 slice of Berkshire, 219 km² from Reading and Caversham in the west to Bracknell in the east, plus the whole M4 across it from Junction 12 (Theale) to Junction 8/9 (Holyport): Reading town centre, Cemetery Junction, Earley, Woodley, Winnersh, Wokingham and Bracknell, and every village, lane, footpath, lake and river between them (Sonning, Twyford, Charvil, Hurst, Dinton Pastures, Sindlesham, Shinfield, Arborfield, Binfield and more). It starts in **sandbox mode**: you control Cal Ward and can explore indefinitely. There are no missions, objectives, phone calls, deliveries or sales. The cannabis-empire layer from the v0.3–v0.5 prototype will sit on this world later; its save data is carried along untouched.

* `CLAUDE-PROMPT.md`: the brief this version implements.
* `docs/COVERAGE.md`: what matches reference data, what is inferred or estimated, and what still needs work.
* `docs/SOURCES.md`: asset and source register (licences, dates, signing key).
* `docs/verification.json`: computed comparisons of the world against its inputs.
* `docs/captures/`: gameplay captures, `acceptance-run-8x.mp4` (the whole touch-driven run at 8× speed; software rendering here ran at ~1 fps), `acceptance.json` (step log) and landmark views (`L*.png`).
* Green County 0.40.0 development APK (signed; about 127 MB with the TV episodes, over GitHub's 100 MB file limit, so it's handed over with the release rather than kept in `builds/`: see `builds/README.md`). v0.7 added the visual overhaul; v0.8 Grok's simulation and performance work; v0.9 detailed people and cars (with sports models), camera modes, summer lighting with screen-space reflections, 60 fps streaming work and LIDAR-measured buildings; v0.10 FSR upscaling with dynamic resolution, a baked cloud sky, distant car LODs, procedural house detail, street furniture with telegraph wires, and baked faces and hair; v0.11 real driving physics, impulse collisions with damage, rebuilt car bodies with per-pixel lamps and glass, tyre marks and smoke, headlight pools and engine sound; v0.12 merges every agent's work: GPT's Road Atlas and sat-nav, start/pause menu, DualShock controller, rideable buses and trains with interiors, resident routines and fire crews; Grok's lived-in town look (roads, gardens, tree species, glazed chain shopfronts); 124 licensed sound recordings; the physically based sky, stars and rain; v0.13 detailed rigged models for Cal and Leon with their full animation sets; v0.14 the brothers' Range Rover; v0.15 a visual pass: properly green, leafy trees, shrubs and leafy hedges filling open ground, emptier car parks, solid Range Rover glass and clad big-store walls; v0.16 things give way: lamp posts, poles, young trees, bins, benches, hedges, shrubs, fences and garden walls break, topple, fly or flatten instead of stopping you dead, and crashes throw glass, paint, plastic, sparks, plates and trim, jolt the body and steam; v0.17 the whole map: the world grew from the district discs and A329 corridor (52 km²) to the whole study area (206 km²), so every road, back lane (Sandford Lane, Lodge Road, Whistley Mill Lane...) and footpath is in, and every lake and river (Dinton Pastures, South Lake, Whiteknights, the Thames, Kennet and Loddon) has a real level, a carved bed and water you can swim in (`docs/MAP-AUDIT.md`); v0.18 the whole M4 across the map, J12 Theale to J8/9 Holyport (it used to stop where it left the study area near Hurst), with the terrain extended from the same LIDAR, and every building's height measured from LIDAR; v0.19 roads, bridges and railways: the drawn road meets the traffic everywhere (cut-down ground, decks over sagging ground), bridge piers in central reservations and clear of every road and track, headroom under every bridge, bus stops on the footway, platforms at every station, and the Great Western main line's fast and slow lines with up and down services; v0.20 nothing in the carriageway and real sound only: no lamp post, tree, telegraph pole, bin, bench, wheelie bin or bridge pier stands in a road anywhere on the map (whole-world audit), traffic no longer overtakes queues onto the wrong side, roundabout islands are grass not tarmac; every sound is a real recording (tyres, road roar, rain, wind, a British police siren, UK crossing bleeps, real impacts, a real four-cylinder engine), with no synthesised whistles; and new touch controls: a steering wheel (or arrows, or tilt), separate accelerator and brake pedals, a handbrake, a speedometer, and icon buttons on foot; v0.20.1 a real ignition, the Peugeot 308's doors and handbrake ratchet, a horn that sounds for as long as it is held, gravel under the tyres off the tarmac, labelled top buttons, and a brake pedal that always brakes a car rolling backwards (reverse carries on only while the press that engaged it is held); v0.21 wildlife, farm animals and pets that live where and when they really would, and a visual polish pass; v0.21.1 is the same game (every branch's latest work) built with the Android SDK and signed with the original key; v0.22 car handling: assists as on the best mobile racers (Easy or Realistic), so cars no longer spin out, and steering that actually turns the car at speed; v0.23 came in two builds made side by side from v0.22: the brothers' white Range Rover put together from the supplied exterior, dashboard and three seats (the wheels roll, the fronts steer and the steering wheel turns with them), and a redrawn Road Atlas and minimap (sharp at any zoom, every building and pavement drawn close in, roads in road-atlas colours with number shields, street names along the streets, stations, and a brighter minimap that turns smoothly); v0.24 flattens the carriageways, keeps two-way traffic to the left in the towns as well as on the A329 and M4, rebuilds the bridge decks with a centre barrier on the wide two-way spans, halves the NPC and parked cars and adds mopeds and electric scooters; v0.25 brings all of that together in one game; v0.26 fifty-two buildings you can go into, all over the map and marked on it: the trap house on Drovers Way in Woodley, a nicer house on Sonning Meadows in Woodley, The Oracle, and terraces, semis, detached houses, bungalows, cottages, warehouses, offices, shops, pubs and churches; plus the street-life polish: street crowds with distinct faces and clothes, a better walking gait and recovery from knocks, and seated bus and train passengers; v0.27 twenty-three real takeaways from the map you can go into (McDonald's, KFC, Burger King, Popeyes, Wendy's, Nando's, Greggs, Subway, kebab shops, chippies, Domino's, Tortilla) with staff at the tills and food to order, eat in or take away; fuel in every car and sixteen petrol stations to fill up at; cash; the wildlife setting (Plenty or Realistic); and, from the other branches, Grok's first-person Range Rover (shared cabin, raked windscreen, hands on the wheel, Cal's green and Leon's white) and rideable motorcycles with real engine recordings and smoother turns for traffic at junctions; v0.28 is everyone's work checked together, with a polish: Cal's scrambler and Leon's road bike parked across from the Range Rovers at the start (and added to older saves), and the petrol stations' shops sharing the station's marker on the maps; v0.29 eleven real pubs with darts, pool and a fruit machine to play and drinks at the bar, and every interior made to look better (light and shade baked in, dado rails, panelled doors, better chairs and tables); v0.30 a big pass on the streets and on what's inside: homes with real furniture (cushioned sofas, beds with headboards, pillows and throws, kitchens with ovens, hobs, hoods and the kettle and toaster out, proper toilets and basins, towel rails, a fireplace with a mirror over it, clocks, coat hooks, dressing tables, rugs), corner shops with baskets, papers, a freezer and a cash machine, offices with whiteboards, water coolers and filing cabinets, warehouses with exit signs and barriers, and upstairs rooms no longer cut through by a low roof or the hillside; outside, shop glass you can see into (lit shelves, strip lights, people browsing), dark shopfront frames, sharper and bigger shop names that keep their proper proportions on any width of fascia, a name board on every shopfront (what kind of shop it is where the map gives no name), shop glass that reflects more and shows less of the shop the more obliquely you see it, windows reflecting the street rather than bright sky, offices in three styles (punched windows, ribbon glazing, curtain walling), blocks of flats with balconies, floor slabs and stair cores, sills only under windows, straight-edged town ground, and gully grates, manhole covers and sealed cracks in the roads; and, from the other branches, pedal bikes, e-bikes and electric cars with batteries and charging, a more detailed traffic fleet with recorded engine and road sounds, a longer fuel range, full beam and continuous night lighting, Android-aware graphics presets with adaptive weather rendering, and the developer controls as a mobile testing console (the Android game-mode hooks in `tools/android` need an SDK build of the wrapper; this APK reuses the previous one, and the game falls back to its own presets); v0.31 the indoor camera: it stays well under the ceiling (in a pub, below the beams), its near plane comes in so it never cuts through a ceiling or wall, it keeps off the walls and only passes through a doorway below its head, and it comes in front of, ducks under or swings round tall furniture, hanging lamps and the shopping centre's walkways instead of ending up inside them. v0.32 weapons and fighting: ten weapons from the owner's Silo armoury with their real firing and reload recordings, a weapon wheel, both brothers holding, aiming, running and reloading with each one properly; punches, kicks and knife slashes with real hit reactions; bullets that mark walls, the ground and cars and drop people; the police only come for assault, gunfire and robbery (not crashes); 24 more real corner shops and petrol station shops to rob; brakes that bite at once; and new darts and pool. v0.33 GTA-style targeting (hold Aim to lock on, swipe to switch, auto-aim when firing), the guns held properly on the move (the upper body turns to the aim instead of the arms crossing over), people who react to where they're shot (a stumble forward from behind, a knee going from a leg wound, spun by an arm wound, some running off hurt, some going down), street furniture and cars that react to gunfire (lamps shot out, bins knocked flying, tyres going flat, car alarms), Leon standing properly at rest, a Dev weather choice that holds, new quality presets (low 720p/60, medium 1080p/60, high 1440p/30) with fewer cars and people, and the streets as chains of lights at night. It also merges the vehicles/emergency-response branch: paramedics for injured drivers and people struck by cars, police road stops and officers leaving their cars to chase on foot, and the brothers' Woodley home with a sofa, a TV and a games console (crashes between cars still don't bring a pursuit). v0.34 streams the world the way GTA San Andreas does: full detail only round you, cheap stand-ins further out, and haze over the edge, so far less is loaded and drawn at once. v0.35 makes the presets ones a phone can hold (Low 720p up to 120 fps, Medium 1080p at 60, High the screen's full resolution up to 4K at 30): shadow maps and real lights only on High, blob shadows under people, tiles added a few milliseconds at a time so driving fast doesn't stutter, and the crosshair now true for every gun. v0.36 brings in the supplied packs: four in five pedestrians are now one of fourteen real-looking citizens from the supplied NPC pack, fitted to the crowd's skeleton so they walk, stand, sit and react to blows and shots like everyone else; ten cars from the supplied car pack join the traffic in everyday paint; and the police put out traffic cones behind crashes and breakdowns (drive into one and it goes flying). Only Cal and Leon remain as rigged models (the officer and civilian models are gone). There are more pedestrians and far fewer parked cars; the procedural crowd that's left looks better and reacts properly when hit; Low gets shadows under people and the brothers and sky reflections; and the frame pacing is steadier, with less garbage made every frame. v0.37 plays on a PlayStation controller the way GTA V does (see Controller below): every menu, the weapon wheel on L1 with a stick, the pub and console games with a pointer, rumble for every shot, punch and crash (through the Android app, the controller's own motors), and on a DualSense in a desktop Chrome or Edge the adaptive triggers and lightbar. The brothers' TV is a big 16:9 set you sit in front of: local news (with what the police are dealing with), football, the weather, music, nature, the games console. The four supplied real cars (BMW X3, BMW M3, Volvo S60, Mercedes EQC) join the traffic, the bus stops use the supplied kit's shelters and flags, and ChatGPT's 155 more homes and 25 shops (298 places to go into in all) and room finishes are merged in. v0.38 fixes what made v0.37 hard to play: the supplied people carrier was built back to front, so it drove along tail first in traffic and when you drove it (it faces the right way now, and a test checks every supplied car); the brothers' Range Rovers are back (v0.37 stopped drawing them); each new car drives, sounds and fills up like the fleet car it matches (the M3 like the coupé, the X3 and the pickups like the SUV, the EQC as an electric SUV, and so on) instead of all like a hatchback; and aiming is **free aim** by default: no auto-aim and no snapping, the rounds go exactly where the crosshair in the middle of the screen is (it turns red over a person), the pad's right stick aims on a fine curve while L2 is held, and on touch a quick tap on Aim keeps the gun up and you can slide your thumb on Fire or Aim to aim. GTA-style lock-on is still there as Settings → Aiming → Lock-on (auto aim). v0.39 brings in ChatGPT's map, home and TV work: the Road Atlas finds places for you (Houses, the brothers' home, Shops, Food, Pubs, Petrol stations, Stations, other buildings, districts and landmarks, nearest first: step through them with ‹ › (L2 / R2 or the D-pad on a pad) and Set waypoint), the main menu has Explore map, Nearest shop and Nearest house; every house's sofa faces its TV and every kitchen gets its units and fridge, and you can sit on the sofa and watch TV in any home; and the TV has the episodes on it, offline in the app: South Park and All or Something (United), with full screen, previous and next episode and the episode list. v0.40 rebuilds the police as GTA V's wanted level (see Police below): only a killing brings them after you; one to four stars they use Tasers, stingers, the PIT, ramming, roadblocks and boxing you in to stop you, and five brings armed response; you have health, and you can be Busted or Wasted. There are about twice as many people on the streets. The ambulance service and the fire brigade work the whole map, properly (see Emergency services below): paramedics wheel out a stretcher, treat whoever's lying hurt or dead, lift them on and load them into the ambulance; fire crews run a hose from the pump and put a burning car out with a jet of water. Taxis work the streets (wave one down), and the brothers have a **phone** (D-pad up, N, or the Phone button) with **Kerb**, a ride app: book a car, it comes to you, you ride in the back (or skip the journey) and pay the fare in cash. ChatGPT's car and home radio is merged in (D-pad left in a car or at home; its stations need the audio pack in `www/radio/`, which isn't in the repository). v0.41 makes a gunshot look like one (see Gore below): blood thrown from the wound, spatter up the wall behind, the wound soaking through their clothes, pools spreading under the dead, drips behind the wounded, and deaths that vary with where and how they were hit; you can take anyone's vehicle (any car on the road with someone at the wheel, including the supplied BMWs, Volvo and Mercedes, and any bike, moped or scooter: the driver dragged out, the rider booted off); hit a cyclist or motorcyclist and they're thrown off and the bike goes down; cars take several hard crashes before they smoke; and a crash is an impact now, not a billiard shot: the car you hit lurches a few metres and slews to a stop, yours stops hard, with dust and steam. v0.41.1 fills the streets: about twice as many people again (up to 110 / 190 / 280 at once on Low / Medium / High), coming out nearer to you rather than spread thin to the edge of what's drawn, never fewer than a couple of dozen about a town even at night (fewer out on the lanes and in the hamlets: the crowd follows how built-up the place is, from the streets and paths around you, and the wildlife still reads the old footfall, so the foxes, hedgehogs and dog walkers come out as before; and as the evening draws in, the extra people go indoors, a few at a time, instead of standing about outside their homes until seven in the morning), and the town centres properly busy at last (Reading, Bracknell, Wokingham and Woodley's precinct on Crockhamwell Road: the crowds were meant to thicken towards them, but the centres were placed by district name, Woodley's half a kilometre from its shops, and none counted).
* `docs/PERF-CHECKLIST.md`: how to record real frame times on a phone with the perf flythrough.
* `docs/handoff/grok.md` and `docs/briefs/visual-overhaul-notes.md`: hand-off notes for the simulation/performance and visual work.

## New in v0.89.0 (Neon & Body Kits That Fit, Smooth Car Shadows, Bigger Explosions, Proper Sights & Full Controller Control)

* **Neon underglow that sits right (`src/vehicles.js`, `src/carCustom.js`)**: the light pool lies on the real road under the car (a plane through the ground beneath its four sides), trimmed to its footprint, so it no longer sinks into a cambered road or a kerb and changes shape as you drive; real neon tubes under the sills and bumpers ride with the suspension. Every car.
* **Body kits fitted to every car (`src/bodyKits.js`)**: each car's own body is measured when it loads (boot deck or tailgate, roofline, sills between the arches, bumper lips, width), the Range Rovers from their hand-made model; spoilers stand on the actual boot lid or tailgate, and new kits (Street Lip, Sport with splitter and finned diffuser, GT Widebody with arch flares and canards, Rally) are built to fit.
* **Smooth car shadows (`src/main.js`)**: while your car moves the sun's shadow map is redrawn every frame (it lagged two or three frames, a blocky shadow sliding over the car), with soft filtering.
* **Explosions (`src/fireFx.js`, `src/vehicleFire.js`, `src/combat.js`)**: fuel, rocket and secondary-pop styles, each blast different (fireball size and colour, mushroom caps, smoke); rockets with a white flash, shock ring, spark streaks, earth plume and scorch; cars thrown away from the blast with matching spin, landing on wheels, side or roof; secondary pops, a burning fuel pool and burning chunks trailing smoke.
* **Sights (`src/hud.js`, `src/combat.js`, `src/player.js`)**: compact optics when aiming down sights (red dot, holographic ring, ACOG chevron with bullet-drop stadia, rocket range ladder); the sniper scope sways with your breathing (hold breath to steady it: L3, Shift or the Hold Breath button, about four seconds, then it shakes), a shifting scope shadow, lens glare and a breath meter.
* **Feel (`src/haptics.js`)**: every gun its own rumble (pistol snap, shotgun double thump, rifle buzz, sniper kick with an echo, rocket roll), taps for raising the gun, scoping, a dry click and a finished reload; on a DualSense the right trigger thumps back on every shot.
* **Controller everywhere (`src/controller.js`)**: the mod shop fully on the pad (D-pad / left stick move, Cross select and buy, Circle back, Triangle camera, Square spin, right stick orbit, L2 / R2 zoom, L1 / R1 jump, Options leave), Triangle drives into a garage, a random registration for plates; in a scope D-pad up / down zooms and L3 holds breath.

## New in v0.88.0 (The Whole Map in 3D From the Drone, Proper Customs Garages & a GTA-Style Tuning Menu)

* **The drone sees a real 3D map (`src/farCity.js`, `tools/world/bake_far_city.mjs`)**: beyond the streamed tiles the drone used to look down on the far terrain's painted texture lying flat. Now all 82,000 buildings on the map stand up with their real footprints, heights, roof shapes (gabled or flat) and colours (brick, render, slate and tile roofs, metal-clad sheds, office blocks; windows lit here and there at night), and the woods and hedgerow trees rise as crowns, right out to the coast. It stays cheap: one 4 MB baked file, GPU instancing (10-16 triangles a building, 8 a tree), chunks culled by view and switched by distance (houses within 2.8 / 4.5 / 7 km and trees within 1.6 / 3 / 4.5 km on Low / Medium / High; larger buildings to the horizon), nothing built until the drone first climbs, and a per-tile mask on the GPU folds the stand-ins away wherever the real streamed tiles are drawn, so they never double up.

* **Proper customs workshops (`src/garage.js`)**: every garage is now a real industrial unit in ribbed metal cladding with a lit sign, canopy, office window strip and floodlights; inside, a polished epoxy floor printed with the shop's logo and bay lines, an LED turntable under the car with a light ring above it, a steel roof truss with LED panels, a tool wall (chests, pegboard, diagnostic trolley, compressor), a tyre rack and rim display, parts shelving, a paint-mixing station with racks of tins, a wall screen, and the shop's own graphics and banners in its colour. Every static part is merged per material (about 20 draw calls a garage).
* **A GTA-style mod shop (`src/garage.js`, `src/carCustom.js`)**: a menu down the left (banner, breadcrumb, list or colour grid, description, Back / Buy), a stats panel with what's fitted against what you're previewing (gains in green, losses in red) and a slim top bar; the game HUD steps aside. Highlight an item to see it on the car, tap again to buy and fit it there and then; the camera swings to the wheels, the back, the lights or low for the neon as you go. Keyboard: arrows, Enter, Backspace.
  * **Respray**: 11 paint types (Classic Gloss, Metallic, Pearlescent, Matte, Satin, Chrome, Candy, Chameleon colour-shift, Brushed Metal, Carbon Fibre, Frosted Metallic) over 89 named colours in ten families, 12 metals, 12 chameleon pairs, 5 carbon weaves, 24 pearlescent sheens, secondary colour and two-tone styles.
  * **Liveries**: twin Le Mans, side line, offset rally stripe, bonnet blackout, pinstripe, chequered roof, splinter camo, tiger stripes and lower fade, in the secondary colour (on the brothers' Range Rovers too).
  * **Upgrades as named parts, each with what it does**: Engine (ECU Remap → Race Spec), Exhaust, Transmission (Street → Sequential dog-box with an extra gear), Turbo, Suspension (Lowered → Active Race), Brakes (→ Carbon-Ceramic → Race), Tyres (→ Race Slicks), Weight Reduction (→ Full Race Shell) and Armour 20-100% (takes up to 75% less crash, gunfire and blast damage). All feed the handling model and the ratings.
  * More neons (16), headlight colours (7), window tints (5) and rim colours (12); body repair from the menu.

## New in v0.87.0 (A Real Island Outline & Garages in Proper Industrial Estates)

* **An island, not a rectangle (`src/island.js`)**: the coast used to sit a fixed 230-460 m off the mapped tiles, so from the air and on the map the island was the tile grid's rectangle with rounded corners. Now big headlands and peninsulas run up to ~3 km out to sea between coves and bays, laid out by bearing round the island and blurred into rounded headlands and U-shaped bays, so the shoreline is always one clean line. **No mapped land is touched and nothing is smaller**: the coast only grows outward. The eight named beaches and the coastal resorts sit at the heads of their own sandy bays; a sea lagoon fills the gap between the western lobe and the main body.
* **Headland country**: rolling downland behind the cliffs and dunes, field parcels (each its own crop), soft-edged woods and gorse scrub, copses and hedgerow trees; boulders and sea stacks along every rocky cliff whatever its height; parasols only on the named beaches (the far coves stay wild). Rivers cut off by a headland end in an irregular lake at their own level instead of a straight canal; the others still run out through their estuary. Seals and gulls keep to the open sea (`IslandModel.isSea`), not the headlands or their lakes.
* **Clean beaches**: nothing stands about on the sand any more. Rocks only on real cliff coasts (natural rock shapes on the rock face, at the cliff foot and the odd sea stack, not grey boxes across the beaches); no trees on sand, shingle or rock (coastal pines only on the grass behind); parasols and loungers only in rows in front of the seaside hotels and restaurants; each beach one clean sweep of sand to where the cliffs begin, each named beach and resort keeping its own coast's character (sands sandy, Caversham Crags rocky, a shingle cove). The map's few forecourt canopies that lay beyond the mapped land (they stood on the beach) are dropped, and a terrain shader seam that drew dashed lines of grass along tile borders (across the beaches most visibly) is fixed.
* **The map and the drone see it too**: the overview map grew to 33 x 20 tiles (`tools/world/rebuild_overview.mjs`) and the drone's far terrain to the whole coast with its colour repainted from the coast model (`tools/world/rebuild_far_coast.mjs`), so headlands, beaches, fields and shallows match from the air.
* **Customisation garages in proper places (`src/garageSites.js`, `tools/world/place_garages.mjs`)**: the eleven spray / paint / tuning garages stood in the middle of each town core, on shops, pavements and junctions. Each now has a surveyed plot in its own district: an empty, flat yard beside a real road, outside the town centre, clear of buildings, roads, bays and trees, in the district's industrial estate wherever it has one (Trafford Road and Nimrod Way in Reading, Western Road in Bracknell, Molly Millars Lane in Wokingham, Wharfedale Road in Woodley, Ruscombe Park by Twyford, Shinfield Road by Nores Hill...). The forecourt runs out to the kerb, and no tree, bush, street prop, infill building, wall or fence is put on a plot.

## New in v0.86.0 (Smooth Rugged Coastlines, 3D Animated Ocean Waves, Drone Over-Sea Fix & Tighter Bridge/Road Transitions)

* **Fixed Drone Over-Sea Grassland Bug (`src/droneSky.js`)**: disabled the endless 45 km farmland skirt in island mode and sloped offshore `farTerrain` vertices cleanly below `SEA_Y = 12 m`, so flying the drone high over the coast or miles out to sea never turns the ocean into grassland.
* **Real 3D Animated Ocean Waves (`src/island.js`, `src/app.js`)**: replaced the flat 1×1 ocean quad with a camera-following radially-warped `112 × 112` 3D wave ocean (`34 km` horizon reach, `16 m` snap updates) featuring 3 directional rolling swell trains, whitecap foam crests, turquoise coastal shallows, deep sapphire open sea, and sun glints.
* **Smooth Zero-Drop-Off & Rugged Coastlines (`src/island.js`)**: expanded the coastal ring to 3 tiles (`768 m`), replaced the steep border power-curve with a C1-smooth S-curve (zero vertical drop-off where roads/land meet the coast), and added ridged limestone cliff strata, terraced rocky headlands, and offshore sea stacks on rocky coasts.
* **Tighter Road & Bridge Surface Transitions (`src/roadProfile.js`)**: tightened vertical grade envelopes across all road classes and extended bridge approach slabs down to `0.35 m` height deltas (up to `55 m` reach, `8 m` minimum) to eliminate remaining dips and bridge-end bumps.

## New in v0.85.0 (First-Person & Sniper Face-Glitch Fix, RPG/Grenade Car-Explosion Crash Fix, Smarter AI Shortcut Racers, Detailed Exterior & Interior Garages & Urban Street Art Graffiti)

* **First-Person & Sniper Face-Glitch Fix (`src/player.js`, `src/combat.js`)**: synchronously hides Cal's rigged 3D root on the exact same frame when entering First-Person or zooming into the optical Sniper Scope (eliminating the 1-frame lag and mid-zoom face clipping), adds `+0.12 m` forward eye clearance, guards `Combat.pose()` from overriding first-person viewmodels, enables First-Person indoors, and tunes per-weapon CoD viewmodel offsets across pistol, SMG, rifle, shotgun, sniper, grenade, and RPG.
* **RPG & Grenade Car-Explosion Crash Fix (`src/vehicleFire.js`, `src/combat.js`)**: fixed the `TypeError` crash when detonating un-ignited vehicles with rockets or grenades by auto-initializing `v.fire` inside `VehicleFires.explode()`, snapshotting `traffic.list` / `peds.list` / `vfire.list` during explosions, and staggering multi-car chain detonations (`0.14 s + 0.16 s` intervals) so blowing up one car or an entire traffic jam never crashes.
* **Smarter Race AI Apex-Cutting & Direct Shortcuts (`src/racing.js`)**: AI racers no longer blindly hug the centre of the floor ribbon—they cut inside apexes on corners and scan ahead for direct line-of-sight chord shortcuts to upcoming checkpoints whenever faster and clear of buildings.
* **Impressive Exterior & Interior Car Garage Workshops (`src/garage.js`)**: upgraded every spray & customisation garage with an illuminated `"SPRAY BOOTH · PERFORMANCE · TUNING"` canvas fascia lightbox, cantilevered forecourt canopy with recessed LED downlights, safety bollards, oil drums, exterior tyre stacks, hazard-striped 2-post hydraulic lifts, stainless-top rolling tool chests, blue air compressor, glowing ECU diagnostic trolley, paint-mixing tins, wall-mounted chrome alloy rim showcase, and overhead spray extraction ducting.
* **Urban Street Art & Graffiti Murals (`src/graffiti.js`, `src/app.js`)**: added 6 procedural Berkshire street-art styles (`GREEN COUNTY`, `BERKS`, `RDG 0118`, `WOODLEY`, `TRAP DAILY`, `NO LIMIT`) streamed onto bridge abutment/underpass walls and town-centre alleyway building facades across Reading, Woodley, Caversham, Earley, Wokingham, and Bracknell.

## New in v0.84.0 (GTA 6–Style Aiming & OTS Camera, Call of Duty First-Person Shooting View, Frag Grenades & RPG Rocket Launcher)

* **Clean GTA 6–Style Aiming Reticle & Over-the-Shoulder Camera (`src/hud.js`, `www/hud.css`, `src/player.js`)**: removed the large screen-blocking `#opticOverlay` circle on pistols, SMGs, and rifles—replacing it with a razor-clean GTA 6 pinpoint dot + subtle dynamic precision crosshair that tightens on ADS and turns crimson over targets—paired with a tighter over-the-shoulder 3rd-person aim camera (`dist 1.78–1.95 m`, `0.66 m` shoulder offset) for an unobstructed street view.
* **Call of Duty–Style First-Person Shooting Mode (`src/player.js`, `src/combat.js`)**: added **First person** to the on-foot Camera button (`C` / `V`), placing the camera at eye level (`1.62 m`) with the 3D weapon held in a Call of Duty FPS viewmodel (lower-right hip-fire with walk sway & recoil kickback, smoothly gliding to center eye-line ADS when aiming, and snapping into the `4× / 8×` optical Mil-Dot Sniper Scope on the sniper rifle).
* **Frag Grenades & RPG-7 Rocket Launcher (`src/weaponsData.js`, `src/combat.js`, `src/hud.js`)**: added **Frag grenade** (parabolic throw, wall/ground bounce, blinking fuse LED, 2.3 s detonation) and **Rocket launcher (RPG-7)** (procedural 3D launcher & conical warhead, 58 m/s rocket with glowing flame & smoke trail, instant impact detonation) to the Weapon Wheel—both delivering full blast-radius explosions that launch NPCs and blow up vehicles.

## New in v0.83.0 (RDR2 Dead Eye Slow-Motion Shooting & GTA V Focus Drive Slow-Motion Driving)

* **Red Dead Redemption–Style Dead Eye (`src/specialAbility.js`, `src/combat.js`, `src/app.js`, `src/hud.js`, `www/hud.css`)**: on foot with any firearm, tap **DEAD EYE** (or press `Q` / `CapsLock` on keyboard, `L3 + R3` or `L3` while aiming on a PlayStation controller) to drop world time to **0.28×** for a short **~5.5 s** burst with a warm amber vignette, instant magazine top-up, **75% tighter spread/bloom**, and **60% lower recoil**. Headshots and takedowns refill the meter faster.
* **GTA V Franklin–Style Focus Drive (`src/specialAbility.js`, `src/carPhysics.js`, `src/app.js`, `src/hud.js`, `www/hud.css`)**: while driving, tap **FOCUS** (or `Q` / `CapsLock` on keyboard, `R3` on a PlayStation controller) to slow world time to **0.38×** for a tactical **~5.0 s** burst with an electric-cyan vignette and **+45% cornering grip & braking precision** for threading tight gaps and high-speed hairpins. Recharges automatically (faster at 55+ mph).

## New in v0.82.0 (Ground-Locked Solid Neon Underglow, Fixed Car Shadows, Faster Challenging AI Racers, Upgraded Guns/Rigging & Realistic NPC Gore/Gravity Falls)

* **Solid Ground-Locked Neon Underglow (`src/vehicles.js`, `src/carCustom.js`)**: tightened the neon quad to a ground-flush `1.38L × 1.52W` footprint at `+0.022 m` (eliminating camera-angle parallax drift) and rebuilt the SDF shader (`halfExt = (0.34, 0.30)`, full `solidBody` fill + smooth Gaussian tarmac spill) so neon stays 100% solid under the complete car body.
* **Fixed Car Contact & Sun Shadows (`src/vehicles.js`, `src/main.js`)**: moved contact shadow rendering outside `!v.hasCabin` so cabin/first-person cars always keep their shadow, lowered contact quads flush to `+0.014 m` with richer underbody AO + 4-wheel tyre contact darkening, and tightened directional `sun.shadow.normalBias` (`0.05` / `0.9×` texel) to stop Peter-Panning detached shadows.
* **More Challenging AI Bot Racers (`src/racing.js`)**: boosted `AI_SKILLS` (**Champion** `1.12` skill / `1.16` grip / `0.76 g` late braking / proactive straight-line nitro), matched AI car power & garage tune (`v.tune`) to the player's tuned car, and sharpened full-throttle corner exits while preserving clean door-to-door overtaking.
* **Upgraded Gun Mechanics & Character-to-Gun Rigging (`src/weaponsData.js`, `src/combat.js`)**: added per-weapon `headMult` and `stoppingPower`, snappier gun raise & trigger response, live dynamic firing bloom in `spreadDirs()`, neck/head sight pitch tracking, tighter rifle cheek-weld shoulder pocket, sniper bolt-action hand cycle, and cleaner two-handed pistol/SMG grips.
* **Realistic NPC Gore & Gravity-Accelerated Death Falls (`src/hitReactions.js`, `src/peds.js`, `src/gore.js`)**: replaced floaty smoothstep falls with gravity-accelerated collapse (`gravFall`) + ground impact settle, added an instant `crumple` headshot ragdoll collapse, pavement impact thud sound, richer arterial exit/entry blood spray & wall/ground spatter, faster blood pools, and denser wounded drip trails.

## New in v0.81.0 (Audio-Only Checkpoints, Forward-Aligned Main-Road Race Circuits, AI Skill Tiers & Clean Overtaking, Bridge/Road/Embankment Surface Overhaul)

* **Audio-Only Race Checkpoint Confirmation (`src/racing.js`, `src/hud.js`, `src/audio.js`)**: removed the sat-nav `"Waypoint reached"` toast during races and the cyan checkpoint HUD flash—passing a checkpoint now plays a crisp audio chime while the counter ticks quietly forward.
* **All 22 Race Circuits & Sprints Rebuilt (`tools/racing/build_races.mjs`, `src/network.js`, `src/raceTrack.js`, `www/world/races.json`)**:
  * Added a dedicated `opts.race` main-road routing mode that strongly penalises short residential/unclassified side-road detours (`sideHops = 0`, `reused = 0`, `rev = 0`, 100% main arterial roads on 19 of 22 venues).
  * Added automatic start-line alignment (`alignStart`) so every single circuit and sprint launches dead-straight forward on a wide main road with all 8 grid cars behind the start line—eliminating backwards starts and launch pile-ups.
* **AI Racing Skill Levels & Clean Door-to-Door Overtaking (`src/racing.js`)**:
  * Added 5 distinct AI skill tiers (**Champion**, **Street Pro**, **Clubman**, **Tuner**, **Rookie**) with per-tier pace, grip, braking, and nitro deployment—making top rivals genuinely fast and competitive—and displayed each rival's skill tier on the results board.
  * Upgraded `racingDriver()` with side-by-side spatial awareness and extra player courtesy clearance so rivals actively overtake cleanly around you instead of ramming or barging you off the road.
* **Roads, Bridges, Side Roads, Pavements & Embankments Overhaul (`src/drivingSurface.js`, `src/tiles.js`, `src/roadProfile.js`, `src/tileWorker.js`)**:
  * Added analytical `net.decks()` bridge/ramp/slab candidates directly into `vehicleGround()` and strengthened elevated-deck surface locking + triangle seam tolerance in `drivingSurface.js` so cars can never fall through bridges or bridge joints.
  * Tightened road/side-road dip envelopes and added 3-pass clamped vertical smoothing in `alignRoads()`, plus softer embankment slopes, wider pavement shoulders, and smoother bridge abutment transitions in `tileWorker.js`.

## New in v0.80.0 (WebGPU BindGroupLayout Root-Cause Fix, Body & Aero Garage Mods, Exact Bumper Number Plates & Red-Dot/Holo/2× ACOG Gun Optics)

* **Android WebGPU `Invalid BindGroupLayout` Root-Cause Fix (`src/carCustom.js`, `src/app.js`)**: replaced the 3 extra `uniformArray` buffer bindings (`uCustA/B/C`) in `customBodyNodes()`—which pushed `vehicleMaterial` past Android WebGPU's `BindGroupLayout` uniform/storage buffer limit and triggered the WebGL2 fallback—with a single 192-byte `16×3` RGBA8 `DataTexture` (`custTex`, zero extra buffer bindings!). Automatically resets stale WebGL2 lockouts once on `v0.80` upgrade.
* **Exact Bumper Number Plate Alignment & New "Body & Aero" Garage Mods (`src/carModel.js`, `src/carCustom.js`, `src/vehicles.js`, `src/garage.js`)**:
  * Exported exact front/rear bumper coordinates via `plateAnchors(def, key)` so custom 3D UK number plates sit flush on every procedural and GLB car's bumper recess.
  * Added the new **🏎️ Body & Aero** tab in the garage with **5 Rear Spoilers / GT Wings** (*Stock*, *Carbon Lip*, *Street Sport Wing*, *GT3 Track Wing*, *Twin-Blade Drift Wing*), **4 Ride-Height Stance Modes** (*Stock*, *Street Drop*, *Slammed*, *Off-Road Lift*), **Racing Livery Stripes** (*Twin Le Mans*, *Side Speed Line*), **5 Xenon Headlight Tints**, and an **Auto-Spin (`⟳ Spin`)** toggle button in the top bar.
* **Red-Dot, Holographic & 2× ACOG Tactical Gun Scopes (`src/hud.js`, `www/hud.css`)**: added authentic ADS optical sight overlays for non-sniper firearms—**Reflex Red-Dot** on Pistols, **EOTech Holographic** on SMGs, and **2× ACOG Tactical Scope** on Assault Rifles, alongside the `4× / 8×` Mil-Dot Sniper Scope.

## New in v0.79.0 (Optical Sniper Scope & Per-Weapon Aiming/Optics Overhaul, Anti-Slide Character Animations & Trap Daily Radio Station)

* **Optical Sniper Scope (`4× / 8×` Variable Zoom) & Custom Per-Weapon Aiming Systems (`src/weaponsData.js`, `src/combat.js`, `src/player.js`, `src/hud.js`, `www/hud.css`)**:
  * Aiming the **Sniper Rifle** now enters a full-screen optical mil-dot scope (`#sniperScope`) with a live laser rangefinder (`--- m`), `4× / 8×` variable zoom toggle (`FOV 16° / 8°`, tap button or press `Z`), ultra-fine scoped sensitivity, and automatic character-body hiding so the lens is 100% unobstructed.
  * Every gun class now has its own **aiming profile, ADS FOV, sensitivity, recoil kick, and custom reticle**: tight 4-tick *Pistols*, dynamic compact *SMGs*, circular pellet-spread ring *Shotguns*, and glowing holographic red-dot *Assault Rifles*.
  * Instant trigger response (`s.aim >= 0.32`), dynamic shooting bloom (`--bloom`), punchy vertical camera recoil kick, and crisp **hitmarkers** (white `×` on hit, crimson `×` + metallic tick on headshots/kills).
* **Refined Weapon Holding Rigging & Anti-Slide Main Character Animations (`src/combat.js`, `src/riggedPeople.js`)**:
  * Re-tuned low-ready, shoulder-pocket cheek-weld ADS, and two-handed Weaver pistol/SMG poses so guns sit cleanly in Cal's hands without wrist twist or arm clipping.
  * Fixed character sliding during missions, cutscenes, and free roam by computing real horizontal displacement velocity in `riggedPeople.js` and cancelling idle fidget locks the instant the character starts moving.
* **New "Trap Daily" Radio Station (`src/radio.js`, `www/radio/trap-*.mp3`)**: added all **11 new tracks** from `origin/main` (*Favourite Little Sin*, *Gold Static Century (Remix)*, *Calm Down (Remix)*, *Mazza_l20 – Hardest Prison Freestyle*, *Patterned*, *Rawetugz – Real On Road (Remastered & VIP)*, *Two Phones Anthem*, *Invincible Rawetugz (Remix & Alt)*, and *Turn Back Time (Remix)*) to a brand-new **Trap Daily** (`🔥`) station on the in-car & home radio wheel.

## New in v0.78.0 (Android WebGPU Fix, Smooth Gaussian Neon Underglow, 22 Street Races + Victory Celebration UI & Zoomed-Out Garage Showroom)

* **Android WebGPU Startup & Adapter Fix (`tools/android/src/uk/greencounty/game/Main.java`, `src/main.js`, `src/app.js`)**: enforced `View.LAYER_TYPE_HARDWARE` and full `.wasm`/`.ogg`/`.glb`/`.svg` MIME types in Android WebView, added automatic fallback from `requestAdapter({ powerPreference: 'high-performance' })` to default `requestAdapter()` (fixes mobile GPUs that reject the `high-performance` hint), cleared stale WebGL2 lockouts once on `v0.78` upgrade, and surfaced clear WebGPU adapter diagnostics in *Dev → Quick*.
* **Realistic Soft Neon Underglow (`src/carCustom.js`, `src/vehicles.js`)**: replaced the square box neon shader with a true Euclidean rounded-capsule SDF + Gaussian exponential tarmac light spill inside an expanded `1.75L × 2.15W` quad, eliminating all harsh square edges.
* **22 Street Races Across the Island & Epic Victory Celebration UI (`tools/racing/build_races.mjs`, `www/world/races.json`, `src/racing.js`, `www/hud.css`)**: expanded street racing from 6 to **22 real road-routed races** covering every town, motorway, and country lane (*Woodley*, *Reading IDR*, *M4 East & West*, *A329(M)*, *Bracknell*, *Wokingham*, *Caversham*, *Earley*, *Winnersh*, *Shinfield*, *Tilehurst*, *Sonning*, *Twyford*, *Binfield*, *Arborfield*, and the 17.4 km *Berkshire Grand Tour*). Upgraded the finish overlay with a golden **CONGRATULATIONS · CHAMPION!** trophy banner, animated falling confetti, podium callouts, time gaps (`+1.4s`), and glowing prize/personal-best pills.
* **Zoomed-Out Full-Car Garage & Upgraded Motorsport UI (`src/garage.js`)**: expanded the showroom bay to `14.4 m × 13.4 m × 5.2 m`, pulled the default orbit camera out (`5.8–7.2 m`) so the entire car from bumper to bumper fits comfortably above the bottom dock, added `🔍−` / `🔍+` zoom controls, and upgraded the dock with icon category tabs, rich Motorsport Performance cards (5-segment progress bars, stat impact tags, stage prices), and a live miniature UK plate preview.

## New in v0.77.0 (Drive-In Garage Door & Unobstructed Showroom UI, Tyres Tuning, Custom UK Number Plates, Coastal Fixes & Calibrated Audio/Engine Overhaul)

* **Animated Drive-In Garage Door & Unobstructed GTA 6-Style Showroom UI (`src/garage.js`)**: every town customisation garage now features an animated full-height roller shutter door that smoothly rolls open as you drive up (`< 22 m`) so you drive straight into the brightly lit showroom bay. Replaced the old 48% right-side drawer (which covered the car) with a sleek, translucent **bottom slim glass dock** (`max-height: 168 px`), compact floating top-left live car-rating pill, compact top-right action bar with 5 quick camera angle presets (`3/4`, `Side`, `Front`, `Plate`, `Wheels`), and full-screen 360° touch/mouse orbit—leaving over 75% of the screen completely open to view your whole car as you upgrade it.
* **5-Stage Tyres Upgrade & Custom 3D UK Number Plates (`src/carCustom.js`, `src/carPhysics.js`, `src/vehicles.js`, `src/garage.js`)**: added a 5-stage **Tyres** upgrade (*Stock → Street Grip → Sport Compound → Semi-Slick → Track Cup → Race Slicks*) that substantially boosts cornering grip (`mu`), braking (`brakeMult`), and live Handling/Braking ratings. Added a dedicated **Plate** tab in the garage with custom text (up to 8 characters) and 5 plate styles (*UK Standard*, *Classic Black*, *Green EV Strip*, *Carbon 4D*, *Private Gold*) rendered live on front and rear 3D plates across every 4-wheel car (including GLB sports cars & Range Rovers).
* **Engine Sounds & Whole-Game Audio Levelling (`src/engineVoice.js`, `src/audio.js`, `src/radio.js`, `src/gameMenu.js`)**: removed the hard `1.45×` playback-rate ceiling in `rateFor()` that made car engines top out early, replacing it with a smooth soft-knee rev curve all the way to redline plus a warm low-mid exhaust shelf filter that deepens and adds overrun pops/crackles as you upgrade your car's Exhaust. Added calibrated **Engine & Cars** and **Effects & World** sub-mix buses, a 28 Hz sub-rumble highpass + mastering compressor/limiter, and 4 persistent volume controls (*Master*, *Engine & cars*, *Effects & world*, *Radio & music*) in **Menu → Settings**.
* **Coastal Terrain & Dangling Road Stub Fixes (`src/island.js`, `src/coastClip.js`)**: clamped coastal beach elevations inland of the shoreline strictly above `SEA_Y` and offshore seabed strictly below `SEA_Y` (plus estuary water bank caps) so sea water never rises above dry beach sand; widened coastal road clipping margin and added 3-pass iterative dead-end stub pruning to eliminate random dangling coastal road stubs.

## New in v0.76.0 (Enterable Garage Showrooms, 5-Stage Car Tuning & Ratings, Custom Rim Styles, Colour Gradients & Clean Racing HUD)

* **Enterable 3D Garage Showrooms (`src/garage.js`)**: upgraded all 11 town customisation garages into full drive-in workshop & showroom buildings with chequered showroom floors, light-painted interior walls with neon racing stripes, rolled-up roller shutters, 2-post hydraulic car lifts, rolling tool chests, workbenches, tyre racks, and overhead white showroom LED strips so your car's colours, gradients, rims, and finishes gleam cleanly during preview.
* **5-Stage Performance Tuning & Live Car Ratings (`src/carPhysics.js`, `src/carCustom.js`, `src/garage.js`)**: added 5 upgrade levels (`Stock` → `Stage 5`) each for **Engine**, **Exhaust**, **Brakes**, and **Suspension** wired directly into `carPhysics.js` (`kw`, `vmax`, `redline`, `mu`, `cg`, `brakeMult`), paired with live 0–100 **Speed / Accel / Handling / Braking** stat bars, horsepower, top speed (mph), and **Class (`D`–`S+`)** badges with `+delta` previews for every car in the game.
* **Custom Rim Styles & Colour Gradients (`src/carCustom.js`, `src/vehicles.js`, `src/heroCars.js`)**: added 6 selectable custom rim styles (*Stock*, *5-Spoke Sport*, *10-Spoke Mesh*, *8-Spoke Deep*, *Forged Y-Spoke*, *Multi-Spoke Drift*) and smooth **Front → Rear** & **Top → Bottom** colour gradients across all cars including the Range Rovers.
* **Cleaner Racing HUD (`src/racing.js`, `www/hud.css`)**: removed the repetitive per-checkpoint `CHECKPOINT X/Y` popup banner during races (keeping lap & `FINAL LAP` splits clean) and moved the controller-mode Nitro gauge to the **top-right** so it never blocks the car or road when a gamepad is connected.

## New in v0.75.0 (Town Car Customisation Garages, 32 Paints, Pearlescent/Metallic/Matte/Chrome, Two-Tone, Underglow Neons, All-Car Audit & 1080p/60 · 720p/120 · 480p Presets)

* **11 Customisation Garages Across Almost Every Town (`src/garage.js`, `src/hud.js`, `src/mapView.js`, `src/devMenu.js`, `src/app.js`)**: added drive-in customisation bays with neon fascias and glowing tarmac pads in *Woodley*, *Reading*, *Bracknell*, *Wokingham*, *Earley*, *Caversham*, *Winnersh*, *Twyford*, *Tilehurst*, *Shinfield*, and *Sonning Riviera*—all marked on the Road Atlas, Minimap, Atlas Finder (*Custom Garages*), and *Dev → Travel*. Drive in and tap **Customise Car** (or press `E`) for a live orbiting showcase camera, instant live previews, and full bodywork repair on apply.
* **Deep Car Customisation — Paints, Finishes, Two-Tone, Underglow Neons, Rims & Tint (`src/carCustom.js`, `src/carModel.js`, `src/vehicles.js`, `src/heroCars.js`, `src/save.js`, `src/traffic.js`)**: 32 curated automotive paints, 6 paint finishes (*Solid Gloss*, *Metallic*, *Pearlescent* with 12 iridescent sheen tints, *Matte*, *Satin*, *Chrome*), 5 two-tone patterns (*Single Colour*, *Roof & Pillars*, *Upper / Lower Split*, *Bonnet & Roof*, *Front / Rear Split*), 8 wheel/rim finishes, 4 window tint levels, and 10 underglow neon colours including animated *Rainbow Pulse* (single instanced draw call, zero extra vertex buffers via 16-slot GPU uniform table). Saved automatically across reloads on personal and fleet vehicles.
* **All-Car Paintability & Model Audit (`src/vehicles.js`, `src/heroCars.js`, `src/carModel.js`)**: fixed body-panel repainting on *Mercedes G-Class*, *Jeep Renegade*, *Offroad*, *SUV2*, and *Wagon*, upgraded every imported car pack shader to full PBR clearcoat/metallic/pearlescent/two-tone support, and wired Cal's and Leon's Range Rovers for full customisation and rim paint.
* **Updated Graphics Presets (`src/perf.js`)**: **High** targets **1080p @ 60 fps**, **Medium** targets **720p @ 120 fps**, and **Low** targets **480p @ 120 fps** (with `outputRatio()` floor lowered to `0.35` so 480p renders at true 480p on high-DPI phones).

## New in v0.74.0 (Coastal Road Clip & River Estuaries, Cockpit Overhaul, Crisp Cat's Eyes, Urban Infill, Planted Roundabouts & Vibrant Polish)

* **Zero Floating Coastal Cars & Seamless River Estuaries (`src/coastClip.js`, `src/network.js`, `src/island.js`, `src/main.js`, `src/mapView.js`, `src/traffic.js`, `www/world/coast_edges.json`)**: `clipToIsland()` trims every road edge that extended past the island shoreline and removes dead sea edges from routing, spatial lookups, traffic, buses, parked slots, pedestrians, tile surfaces/markings, and the Road Atlas/Minimap—turning cut ends into clean dead-end nodes so traffic never drives or floats over beaches or open sea. All 79 coastal river/lake mouths in `coast_edges.json` now carve natural widening estuary channels and emit sloping river-to-sea water surfaces so rivers flow seamlessly into the ocean instead of stopping abruptly.
* **First-Person Cockpit & Mirror Overhaul (`src/carInterior.js`, `src/carModel.js`, `src/heroCars.js`, `src/player.js`)**: replaced blinding HDR mirror reflections with tone-compressed rear-view and wing mirror shaders (plus a road/horizon fallback on Low), aimed the rear-view camera cleanly behind the rear bumper (`aimMirrorCamera`), slimmed the dashboard binnacle, A-pillars, visors and rear-view mirror housing for an unobstructed windscreen view, widened the driver FOV (`65°` / `67°` Range Rover) with eye-lift, refined cabin materials and interior colour themes, and redesigned the centre infotainment screen with live heading, radio card, and green waypoint banner.
* **Crisp Motorway Cat's Eyes — Zero "Falling Snow" Glare (`src/materials.js`, `src/raceFx.js`)**: raised stud roughness (`0.9`), clamped `envMapIntensity` (`0.18`), added near-distance fade and non-blooming retroreflection on motorway cat's eyes, and raised the unboosted white speed-line threshold so studs stay sharp in the tarmac at speed.
* **Urban Infill, Landscaped Roundabouts, Thinned Non-Forest Trees & Punchier Vibrancy (`src/streetDressing.js`, `src/tileWorker.js`, `src/materials.js`, `src/tiles.js`, `src/post.js`)**: added 8 Berkshire suburban town cores (*Earley*, *Winnersh*, *Caversham*, *Whitley*, *Shinfield*, *Sonning*, *Twyford*, *Tilehurst*) and `planTownInfill()` to fill empty tarmac/hardstanding/brownfield spaces with British shops, cafés, townhouses, pocket planters and benches at zero extra draw calls; detected roundabout islands (`findRoundabouts`) and landscaped them with stone kerbs, turf beds, vibrant flowerbeds, evergreen shrubs and ornamental trees; kept forests (`lc === 5`) lush while thinning scattered non-forest trees; and enriched foliage, flowerbed and AgX post-grading vibrancy.

## New in v0.73.0 (Un-Blanked 360° Island Atlas & Beaches, UK Coastal Seagulls & Seals, Shop Glass Polish, NPC Street Fixes, Anywhere Waypoints + Green Floor Arrows & Trail-Braking Steering)

* **Full Un-Blanked 360° Island Map & Named Beaches (`tools/world/rebuild_overview.mjs`, `src/mapView.js`, `src/hud.js`, `src/island.js`)**: rebuilt all 420 overview map PNGs (`7168 × 3840` at `4 m/px`) with zero darkened/blanked-out coverage shroud so the entire mapped county, 360° island shoreline, turquoise surf, stony cliffs, and golden sandy beaches are 100% bright and visible at every zoom; added dynamic close-in 2 m coastal vector tiles (`buildCoastTileVec`), a *Sandy beach* legend swatch, an *Island* full-overview zoom button, and 8 named beaches (*Sonning Golden Sands*, *Palm Point Beach*, *Sunset Cove Beach*, *Coral Bay Sands*, *Twyford North Beach*, *Shurlock Bay Sands*, *Arborfield South Sands*, *Caversham Shingle Cove*) on the Road Atlas and Minimap.
* **Authentic UK Coastal Wildlife — Seagulls & Seals, Zero Geese in the Sea (`src/wildlifeSpecies.js`, `src/wildlifeModels.js`, `src/wildlifeSim.js`, `src/wildlife.js`)**: blocked freshwater waterfowl (geese, ducks, swans, herons, coots, grebes) from spawning or swimming in sea water (`W.sea`); added UK herring gulls (`seagull`) wheeling and soaring on coastal updrafts and walking the tideline, plus Atlantic grey & harbour seals (`seal`) with custom 3D flipper geometry swimming, spy-hopping, and diving in coastal waves and basking on sandy beaches.
* **Natural Shop Window & Coastal Glass Reflections (`src/materials.js`, `src/coastalResorts.js`)**: fixed `buildingMaterial` ground-floor shopfront interior parallax (`isShopGlass` open-plan depth, continuous back-wall `hx` shelf coordinates, consistent `roomSeed`, and masking upper-storey curtains/blinds off ground-floor shops) and calibrated `envMapIntensity` (`0.24`) + plate-glass roughness so shop windows show crisp stocked interiors without mid-pane wall seams or empty-sky chrome glare.
* **Zero Street Pop-In & Smooth Pavement NPCs (`src/peds.js`, `src/neighbourhood.js`, `src/police.js`)**: geometric + landcover `onCarriageway()` enforcement in `spawnSafe()` and `keepOffRoad()`, pavement placement for commuter drivers and foot-patrol officers, loading-only startup spawn gating, smooth lateral kerb avoidance in `walk()`, and loop-free `doorWalk()` / `reattach()` transitions eliminate NPCs appearing in streets or twitching on kerbs.
* **Waypoint Anywhere + Green 3D Floor Guidance Arrows & Settings Toggle (`src/navigation.js`, `src/navArrows.js`, `src/gameMenu.js`, `src/hud.js`, `src/app.js`)**: expanded multi-radius road snapping with cross-country / beach first- and last-mile legs (drawn dashed on the Atlas & Minimap) lets you drop a waypoint anywhere on the island; `NavArrows` renders race-style emerald-green directional chevrons hugged to ground slopes ahead of you (single instanced draw call + destination ring), toggleable via **Menu → Settings → Waypoint arrows (On / Off)**.
* **Crisp Trail-Braking Steering & Responsive Controls (`src/carPhysics.js`, `src/input.js`)**: cornering-aware ABS + EBD modulation reserves ~81% of front lateral tyre grip and balances rear brake share when steering under braking so cars turn crisply into corners while slowing down instead of ploughing straight, paired with snappier steering wheel (`WHEEL_R = 76`), wider left-thumb zone (`48%`), and quicker button steering response.

## New in v0.72.0 (Green County Island, Coastal Resorts, Traffic & NPC Overhaul, Road/Bridge Fixes & Brighter World)

* **360° Organic Island Coastline & Ocean (`src/island.js`, `tools/world/build_coast_edges.mjs`)**: wraps the entire outer boundary of the mapped landmass in a 512 m procedural coastal ring stitched seamlessly to real boundary elevations (`www/world/coast_edges.json`), surrounded by an infinite sparkling TSL ocean (`IslandOcean`, single draw call) with turquoise shallows, sapphire depth, rolling swells, whitecaps, and full ocean swimming. Features organic coves, headlands, golden sandy beaches with umbrellas/loungers/coastal pines on low edges, and rugged stony cliffs/boulders/sea stacks on high edges.
* **8 Coastal Hotels & Seaside Restaurants with Enterable Interiors (`src/coastalResorts.js`, `src/interiorPlan.js`, `src/interiors.js`, `src/food.js`)**: handcrafted seaside hotels (*The Grand Azure Hotel*, *Sovereign Sands Resort*, *The Cliffs Pavilion Hotel*, *Sunset Cove Hotel*) with colonnades, glass balconies, illuminated signs, infinity pools, multi-floor lobbies, cocktail bars, and upstairs luxury sea-view suites, plus coastal fine-dining restaurants (*La Mer Seafood & Grill*, *The Pierhouse Brasserie*, *Driftwood Cliff Restaurant*, *Coral Bay Terrace*) with awnings, timber dining decks, open grills, and bespoke seafood/bar menus. Fully integrated into the Road Atlas (*Coastal hotels*, *Seaside dining*), Minimap, and Dev → Travel menu.
* **Collision-Free, Non-Robotic Traffic (`src/traffic.js`)**: zero-allocation 2D spatial hash grid and `spatialGap()` swept-box + crossing-intersection prediction across all edges, roundabouts, merges, and parked cars eliminate cars driving through cars; deterministic deadlock tie-breaker resolves junction standoffs; hard anti-penetration clamping prevents telescoping even on far ticks; mid-edge curvature speed lookahead, jerk-limited pedal smoothing, braking pitch dive, and subtle cornering body roll deliver natural human-like driving.
* **NPCs Strictly Off Roads & Zero Reappearing (`src/peds.js`)**: strict `spawnSafe()` frustum + speed-scaled bubble + forward-cone + non-road/non-water guards stop NPCs popping into view; `atDoor` no longer vanishes NPCs while watched; widened kerb margin (`0.58 m`), side-preserving junction transitions, non-road `doorWalk`/`follow`/separation checks, and a fast `keepOffRoad()` clamp keep NPCs safely on pavements with richer purposeful town and seafront routines.
* **Smoother Roads, Pavements & Bridges (`src/tileWorker.js`, `src/roadProfile.js`)**: smooth junction-flare elevation blending, tighter road triangle sag/dip subdivision, terrain carving beneath pavements/paths/plazas, deeper kerb skirts, seamless bridge approach transition aprons, deeper abutment/pier footings, and refined road vertical envelopes eliminate road dips, ground poke-through, and bridge steps.
* **Brighter, Vibrant Coastal Summer Visuals (`src/weather.js`, `src/materials.js`, `src/main.js`, `src/post.js`, `src/tiles.js`)**: bright sunny default weather (`clear`, 11:00), lush summer greens, sunlit golden sand, clear turquoise-blue rivers/lakes/ocean, cleaner pavements/plazas/facades, and crisp AgX daylight grading at zero extra GPU cost.

## New in v0.71.0 (Living World, Zero Pop-In & FPS Overhaul)

* **Zero pop-in vehicles, buses & emergency units**: `Traffic.spawnSafe()` blocks spawning inside the camera frustum, within a speed-scaled minimum bubble, and inside the player's forward driving corridor; buses (`Buses.update`), kerbside parking (`Parking.onLoad`), and emergency units (`Emergency.sendFrom`) all enforce strict out-of-sight spawn & vehicle clearance, while `VehicleRenderer.draw()` eases spawns and far-horizon draw edges smoothly instead of hard-popping.
* **Purposeful NPC life & commuting**: pedestrians immediately adopt time-of-day routines (commuting to work, shops, stations, parks, home, and bus stops across a widened 280 m search); commuters break into a jog to catch approaching buses; waiting bus queues turn toward oncoming buses; alighting passengers head straight to new destinations; buses pull left to the kerb with left indicators and signal right before merging back into traffic.
* **Smarter NPC cars, police, fire engines & ambulances**: all siren vehicles clear a 78 m forward corridor with NPC cars pulling cleanly to the left kerb with left blinkers on; cars brake earlier for zebra crossings and respond to player horns; police patrol arterial town hotspots with livelier natural incidents; ambient cross-town fire engine and ambulance blue-light transit runs keep Berkshire's emergency services genuinely alive.
* **Frame-rate overhaul + richer visuals**: frustum culling behind the camera for vehicles and pedestrians, dynamic per-batch sun shadow-box gating (`castShadow` only when an actor is inside the shadow extent), distant citizen-to-far-crowd batch consolidation (cutting up to 14 citizen draw calls in town centres), budget-aware vehicle LOD & wheel distance culling, halved sky-cube cloud raymarch frequency on Medium/Low & races, and crisper AgX grading at zero extra GPU cost.
* **Clean car bonnets & fast ground light reflections**: calibrated clearcoat roughness (`0.17–0.18`), metalness (`0.24–0.28`), IBL intensity, and restrained High-preset SSR eliminate harsh/ripped-off mirror patches on Range Rover and traffic bonnets/roofs; wet-road & water reflection loops are gated by dynamic `U.wetLightN` (`0` in daylight/dry, capped to `3 / 5 / 8` lights by preset on wet nights instead of looping 16 lights per pixel 100% of the time), and traffic-light / headlight / brake ground reflections are restrained to realistic levels.

## Play

* **Android**: install `builds/Green-County-0.35.0-dev.apk`. It was built in another container from v0.21.1's compiled wrapper and signed with that container's development key (SHA-256 2e5c0581…, the key of v0.19.0, v0.21.0, v0.22.0, the Road Atlas build of v0.23.0, v0.25.0, v0.26.0, v0.27.0, v0.28.0, v0.29.0, v0.30.0, v0.31.0, v0.32.0, v0.33.0 and v0.34.0), so those update in place. Every other build used another key: the original key of v0.20.x and v0.21.1, or the key of Grok's builds of v0.23.0, v0.24.0 and v0.25.0 (d5f3f7bb…). Coming from any of those, uninstall Green County first (saved games on the device go with it). Landscape only.
* **Touch**: on foot, the left thumb walks (a stick appears wherever you touch) and the right drags the camera; Run, Jump, Hit and Pick up sit bottom right, with Get in / Board / Exit above them. Driving, the left thumb steers: Settings → Steering offers a **Steering wheel** you drag sideways (the default; proportional, as Real Racing's and CarX's wheels), **Buttons** (left and right, as GTA's and Real Racing's touch zones: a tap is a small correction, a hold full lock, and letting go centres the wheel) or **Tilt**. Settings → Handling: **Easy** (assists on, the default) or **Realistic** (fewer assists). The right thumb works the GAS and BRAKE pedals (rock between them without lifting), plus Handbrake and Horn. Holding BRAKE at a standstill engages reverse after a moment.
* **Browser**: `npm run serve`, then open http://localhost:8080. Chrome or Edge recommended; WebGPU is used when available, otherwise WebGL2.

Touch controls (landscape): drag on the **left side** to move (a floating stick appears under your thumb). Driving: push the stick up for throttle, pull it back to brake and then reverse, and steer sideways. Drag on the **right side** to orbit the camera. **Run** (on foot) doubles as the **handbrake** in a vehicle (it locks the rear wheels, so it swings the tail round at speed). **Get in / Exit** works on any parked car. **Horn** appears while driving. **Map** opens the full map, **Dev** the developer panel.
Keyboard: WASD or arrows, Shift run, F get in/out (and hail a taxi, get in the back, ask to stop), Space handbrake, H horn, C/V camera, G start a race (reset in a race), B nitro, M map, N phone, P dev panel, Q/E orbit.
Controller (DualShock or any standard-mapping pad): left stick moves and steers, right stick looks. Driving: R2 throttle, L2 brake and reverse, Cross/Square/L1 handbrake, R1 camera view, Circle or L3 horn. On foot: Cross run, Square jump, Circle/R2 hit, L1/R1 pick up a parcel. Triangle gets in or out, boards a bus or train, and requests the next stop. Options or PS opens the menu, and Share or the touchpad opens the Road Atlas. On the Atlas, the stick pans, L1/R1 zoom and Triangle drops a waypoint. D-pad: up the phone, left/right turn the camera 90°. R3 recentres the camera. In menus, the d-pad moves, Cross selects and Circle goes back.
Start menu: **Enter free roam**, **Road Atlas** (search places, drop a pin anywhere and follow the route on the minimap and in-car sat nav) and **Settings** (minimap orientation and size, route colour).

The developer menu (Dev button, P or ` on a keyboard) has tabs along the top (Quick, Vehicles, Items, Weapons, Races, Travel, World, Emergency, Character, Graphics; [ and ] or L1 / R1 on a pad move between them), a search box that finds any button in any tab, and the last eight things you used at the top of Quick. Vehicles lists every vehicle in the game by name, grouped (racing and sports cars first): tap one to be put straight in it or have it parked beside you, in the paint you pick. Items gives anything TechZone sells for free (the drone and its kit, the three fishing rods, tackle and bait, or everything at once) and takes you to the lakes; Weapons puts any weapon in Cal's hands. It still sets the hour and clock speed, forces any weather, soaks or dries the roads, stages incidents, teleports to towns and test spots, shows the performance overlay, saves a performance log and switches between WebGPU and WebGL2.

URL options (browser): `?backend=webgl|webgpu`, `?quality=low|medium|high`, `?perf` (overlay), `?time=17.5`, `?weather=rain`, `?scale=120`, `?sim=4`, `?r0=…&r1=…` (streaming radii), `?post=0`, `?ao=0`, `?ibl=0`, `?grass=0|1`, `?ssr=0`, `?fsr=0` (no upscaling), `?skybake=0` (per-pixel sky), `?tm=aces` (look A/B), `?nobatch` (render batching off).

## Controller (DualShock 4 / DualSense, laid out as GTA V)

| | On foot | Driving |
|---|---|---|
| Left stick | move | steer |
| Right stick / R3 | camera / camera behind | camera |
| Cross | sprint | handbrake |
| Square | jump | |
| Triangle | enter a vehicle, every interaction | get out |
| Circle | reload (punch with no gun) | nitro (in a race) |
| R2 / L2 | fire, attack / aim (free aim: the right stick puts the crosshair on them; with Lock-on in Settings, flick it to switch target) | accelerate / brake and reverse |
| L1 | weapon wheel: hold, point a stick, let go | |
| R1 | pick up | handbrake |
| L3 | | horn |
| D-pad | up phone, left radio (at home) | up phone, right headlights, left radio, down start a race at a start line / reset the car in a race |
| Touchpad / Share / Options | map / map / pause | camera / map / pause |

In menus the D-pad or left stick moves between buttons, Cross chooses and Circle goes back. The pub games and the console games get a pointer on the left stick (Cross clicks and drags). Rumble goes to the pad through the browser or the Android app; the DualSense's trigger effects need Settings → DualSense triggers in a desktop Chrome or Edge (Android has no way for an app to drive them).

## New in v0.70.0 (Gemini's NPC, wildlife, Chapter 1 and frame-rate work, merged on top of v0.69.2)

Gemini's v0.70.0 patch was written against v0.69.0; it is merged here on top of v0.69.2, so the v0.69.2 car-lamp, headlight and car-shadow fixes, the open Woodley spawn and the town-centre street dressing below are all kept. Ultra build: `ULTRA=1 VERSION_CODE=79 npm run apk` makes a fresh install start on the High graphics preset (the richest) instead of Auto; a choice already saved in Settings is kept.

* **NPC realism & smooth biomechanical walking (`src/peds.js`, `src/humans.js`, `src/faceBake.js`)**:
  * Eliminated the choppy "2 fps" / robotic street NPC gait by replacing noisy raw `distance / dt` speed spikes and hard separation teleports with exponentially smoothed locomotion speed, continuous unwrapped stride phase, framerate-independent ground/heading damping, and smooth crowd repulsion.
  * Upgraded the vertex gait shader with asymmetric hip stride, double-peak knee flexion (swing clearance + heel-strike loading cushion), heel-to-toe ankle roll, smooth `C∞` cosine vertical bob, pelvic/shoulder counter-roll, head counter-stabilization, and softer joint blends.
  * Upgraded the 14 supplied citizen models (`texturedLook`) with rest-pose anatomical ambient occlusion, anti-aliased cloth weave & joint-crease normal detail, differentiated skin/hair/shoe/fabric roughness, subtle skin SSS warmth, and corneal eye catchlights on procedural faces.
* **Wildlife & pets realism (`src/wildlifeSim.js`, `src/wildlife.js`, `src/wildlifeModels.js`)**:
  * Extended full-rate animal simulation out to 90 m and added continuous drift-free phase advancement on far LOD ticks plus display-side easing for pitch, head drop, and look so distant herds and birds never stutter.
  * Upgraded quadruped models with multi-segment jointed upper legs, knee/hock joints, tapered shins, paws/hooves, rounder anatomical torso/haunch/chest forms, secondary lower-leg knee/hock articulation in the shader, supple bird wingtip lag, procedural fur/feather micro-texture detail, under-body AO, and glossy eyes.
* **Chapter 1 polish — cow head removed, upgraded cutscenes, and 10 open-order drops (`src/story/cowHead.js`, `src/story/cutscene.js`, `src/story/story.js`, `src/story/markers.js`, `src/hud.js`, `www/data/story/chapter1_opening.json`)**:
  * Permanently removed the cow-head mask from Dez in Chapter 1 so he always keeps his real human head with subtle lip-sync-driven speaking head motion.
  * Overhauled Chapter 1 cutscenes (`lastOrders` in The Shepherd's Crook, `smudge` in Whitley, and kerbside drop handovers) with smooth FOV & look-target camera blends, handheld drift, dramatic camera jolts, warm temporary interior lighting, animated Brian walk-around (no teleport), tapered pint glasses on a swaying tray, duffel bag & taped drop parcel props, and a rear-street police ambush shot on the final drop.
  * After picking up the bag from Smudge in Whitley, **all 10 drops** across Whitley and South Reading appear simultaneously as numbered beacons in 3D, on the minimap, and auto-framed on the Road Atlas so you can plan and complete them in any order (tap any numbered drop on the atlas or drive straight to it; nearest drop auto-routes on Sat-Nav).
* **Heavy-area & racing frame-rate overhaul (`src/perf.js`, `src/atmos.js`, `src/post.js`, `src/main.js`, `src/raceFx.js`, `src/app.js`, `src/tiles.js`)**:
  * Added full LOD0 tile frustum + shadow-box culling, dynamic per-tile `castShadow` gating outside the sun shadow box, missing distance culling for street lamps and fences/walls (`structMesh`), high-speed/racing clutter LOD scaling (`0.72×`), and deferred LOD1/canopy merges during active races.
  * Eliminated dry-weather building-footprint scanline rasterization (`updateCover`), daytime light-pool rasterization (`updateLights`), and dry-road wet-reflection light scanning/sorting (`updateNearLights`).
  * Deferred mid-race 6-face sky PMREM cubemap rebuilds, relaxed racing sun shadow-map cadence by +1 frame, cached all racing-line chevron & gate ground heights (0 ground queries/frame vs 70/frame), downscaled the 2D speed-line canvas on Low/Medium (56% less Android compositor fillrate), paused non-visible ambient world systems during races, protected the 1-tile-per-frame commit cap from single-frame hitches, and sped up dynamic-resolution down-step response in dense town centres.

## New in v0.69.2 (car shadows, lamps, headlights, first spawn and town-centre dressing)

* **Car shadows land on the road, not on the car (`src/heroCars.js`, `src/app.js`).** The detailed hero bodies (the brothers' Range Rover and the GLB showroom cars) used to receive the sun shadow, which put self-shadow and shadow-acne stripes on the bonnet and boot; on Medium/Low, where the sun map only refreshes every 2nd or 3rd frame, the stale shadow also slid over a moving car. Hero bodies now neither cast nor receive; a hidden, car-shaped stand-in (lower body plus glasshouse) casts the shadow on the road instead, only on the presets where the instanced traffic casts too (High), and only within 110 m.
* **Brake and tail lights sit on the lamps (`src/carLights.js`, `src/vehicles.js`).** Lamp glows were placed from the flat ground pose, so whenever the sprung body pitched (braking dives the nose, lifts the tail) or rolled, the glows drifted off the lenses; a 55 cm "nudge toward the camera" then pushed far-side glows past the corner of the car. The renderer now keeps each car's sprung body matrix (`v._bm`) and every lamp (head, tail, brake, reverse, indicator, DRL, siren) goes through `lampWorld()`, the same transform as the mesh. The nudge is capped at 24 cm, the Range Rover's calibrated head and tail lamps move onto the grille and tailgate faces, and the procedural fallback lamps no longer add the wheelbase offset (`wx`) that pushed them off the ends of short bodies.
* **Natural headlights (`src/carLights.js`).** At night the head glows were 76 cm warm blobs with a 3 m streak visible from almost side-on, the cold DRL blob stayed lit beside the dipped beam, and the additive "pool" decal was drawn on top of the real projected beam, doubling the brightness on the road. Glows are now 30 cm, near-white, fade with a steeper off-axis falloff, only streak when you're nearly in the beam, the DRL switches off once the headlights take over, and the additive road pool drops to a soft 40% fill under cars that also get a real beam, instead of lighting the same road twice.
* **First spawn in the open (`src/spawn.js`).** Free roam used to start Cal 4 m from the west shop terrace of Woodley precinct, pressed against Wellies Chemist and its canopy. He now starts mid-precinct at (-2857, -2194) facing north up the walkway, 9 m clear of shopfronts. The Chapter 1 opening (which starts from the pub marker) was already fine and is unchanged.
* **Lived-in town centres (`src/streetDressing.js`, `src/tileWorker.js`).** Reading, Bracknell, Wokingham and Woodley precinct get British high-street furniture planned from the landcover raster: tree seats round small trees, raised brick planters with flowers and benches, planters with litter bins, bare trees in grates, small greens, Sheffield cycle stands, cast-iron pillar boxes, the odd K6 phone box and bollards at plaza edges. Everything keeps 6.5 m from buildings, 5 m from roads, 3 m from paving edges and clear of the spawn and out of car parks, so doors, pavements, parking bays and roads stay open (`tools/test/workerAudit.mjs` over all 3,730 tiles: 0 props in a carriageway). It's merged into each tile's existing structure mesh (trees use the existing tree instancing), so it adds **no draw calls**. Benches, bins, stands, pillar boxes and bollards are breakables like the rest of the street furniture. The town-core header the pipeline never wrote is now derived in the tile worker, which also switches on the long-dormant high-street bins/benches and the core double yellow lines.

Screenshots in this release were taken with SwiftShader software rendering, so colour and bloom differ slightly from a GPU.

## New in v0.69.1 (v0.69.0 plus Gemini's visuals, headlights, buildings, racing and frame-rate overhaul)

Visuals, headlights, buildings, racing & frame rate:

* **Smooth tile streaming & lower GPU overhead (`src/tiles.js`, `src/perf.js`, `src/post.js`, `src/main.js`, `src/signs.js`).**
  * Main-thread tile commits are capped at 1 tile per frame during active play and prioritized along the player's direction of travel; terrain `aslot` buffers are pooled on unload and tile collision cells are indexed per tile (`O(tile)` instead of scanning the whole grid) to avoid GC and main-thread hitches mid-race.
  * Medium FSR feeds the graded pass directly into `fsr1` instead of running an extra full-screen FXAA RTT copy every frame, dropping `renderer.render` CPU overhead by **20–23%** across all three `RaceBench` passes (`parked` 185.6 → 148.9 ms, `cruise30` 48.0 → 36.9 ms, `race70` 55.3 → 42.6 ms).
  * Sun shadow-map updates skip deep night (`sunIntensity ≤ 0.015`), throttle when the sun angle and focus barely move, and run on a 3-frame cadence on Low (`shadow.every: 3`); per-frame `THREE.Color` allocations in `updateLighting` are eliminated.
  * Road markings, street props, and shop signs dissolve smoothly via screen-space dithered distance fades (`markFar`, `propFar`, `signFar`), detail mesh visibility uses a 12 m hysteresis band, and bush cutoff matches `treeDist` so nothing snaps abruptly at speed.
* **Glitch-free racing & balanced rivals (`src/raceProps.js`, `src/raceFx.js`, `src/raceFeel.js`, `src/racing.js`, `src/carPhysics.js`).**
  * All race checkpoint arches (shared unit-radius torus geometries scaled to road width), finish banners, chequered strips, checkpoint number textures, streak sprites, screen flag canvas, and nitro `fireFx` are pre-allocated during race setup/countdown so zero meshes, geometries, or shaders are created mid-race; checkpoint flash uses a zero-allocation timer (`racing.fx.update` down **36%** during `race70`).
  * Start-gantry creation/disposal is deferred while a race is active.
  * Checkpoint detection uses swept segment tests (`crossedGate` / `checkSweptCheckpoint`, `prevPos → currPos`) so high-speed passes during frame hitches never miss a gate.
  * Frame `dt` spikes are clamped (`clampDt(dt, 0.05)`) with fixed-cap physics sub-stepping (`h ≤ 1/120 s`), 2× AI sub-stepping above 25 ms, and smoothed kerb step-ups so cars never jitter or bounce off kerbs.
  * AI rivals get balanced cornering grip (`RIVAL_FEEL`) and crisper exit throttle while strictly keeping v0.67's early smooth braking (`tools/racing/rivalBraking.mjs`: **0** brake stabs, `0.91–1.03 g` peak braking across all 6 venues).
* **Zero sunken hillside buildings & photographic TSL facades (`src/buildingSeat.js`, `src/tileWorker.js`, `src/materials.js`).**
  * Every building samples ground elevation across its full footprint perimeter (every corner and every ~1.5 m along walls, 0.5 m outward along true wall normals) plus its centroid (`minGroundY`, `maxGroundY`, `medianGroundY`). Ground-floor doorways/windows are seated so uphill edges are never buried > 0.25 m, and a matching coursed brick/stone plinth skirt extends 1.2–2.8 m below `minGroundY` so downhill corners never float.

  Measured over every building on the map (86,400) with `tools/test/buildingGround.mjs`:

  | | Before (v0.68.0) | After (v0.69.0) |
  |---|---|---|
  | Buried on every side | 0 | 0 |
  | Uphill edge sunk > 0.5 m (`slopeSunk`) | 1,704 (worst 5.26 m) | 0 (worst 0.00 m) |
  | Floating downhill corner (`floating`) | — | 0 (worst 0.00 m) |

  * Photographic TSL facade pass: deeper directionally shaded window reveals (`0.155 m` on masonry), top lintel shadows, projecting sills, varied pleated curtains and roller/Venetian blinds (strictly preserving v0.68's grazing-angle anti-glare fix), coursed ashlar/engineering-brick plinth skirts with damp-proof course and rain splashback darkening, roof-eaves rain weathering, richer per-building Berkshire brick/mortar/render colour and roughness variation, and crisper recessed high-street shopfronts with stallrisers and fascia contrast.
* **Calibrated vehicle lamps, wet-road headlight pools & paint polish (`src/lampMeasure.js`, `src/carLights.js`, `src/vehicles.js`, `src/carModel.js`).**
  * Exact mesh-calibrated socket layouts (`CALIBRATED_LAMPS`) for the Mercedes-AMG G63, Jeep Renegade, Lamborghini-style wedge, and Range Rover covering headlights, DRLs, brake lights, tail lights, and front/rear indicators (fixing G-Class rear lamps sitting on the rear body rather than the spare tyre), plus flush lens glows across all models.
  * Lightweight instanced ground headlight light-cone pools (`MAXH = 48`, zero extra dynamic scene lights) for the player and nearby lit vehicles (`< 65 m`) at dusk/night and in rain, stretching and brightening cleanly with road wetness (`U.wet`).
  * Refined vehicle paint clearcoat Fresnel, metallic highlights, chrome, balanced glass tint, and night body-line glints.

Cash machines, the backhoe and the farms (v0.93):

* **Cash machines in the walls** (`src/streetAtms.js`, the supplied model in a steel surround) — 98 in all, and each one is also your bank account's cash machine:
  * two at every bank, either side of the doors, set into a stone pier between the windows;
  * one at every shop, takeaway and TechZone in the town and high-street centres, in a dark render pier;
  * one at every petrol station (16), in a brick housing with a lit sign at the edge of the forecourt.
  * A machine that's been ripped out leaves a hole in the wall until it's refitted.
* **Two ways in:**
  * **The Flapper One**, a rare hacking gadget. You get it from the developer menu (Items → Street jobs), or about one in twenty bank vault hauls has one. Hacking takes 10 seconds at the machine and pays £1,500–4,000. Someone may ring it in, and the machine is empty for half an hour.
  * **The ram raid.** Take the farmer's backhoe from a field (`src/farms.js`). Reverse it up to a machine until the digging arm touches it, and it hooks on. Drive off and the machine is torn out and dragged behind on a chain. The alarm brings three stars of police straight away. Get out and the machine drops where it is. Once you've lost the police, break it open on foot for £8,000–16,000. A new machine goes in an hour later.
* **Farm fields** outside Woodley, Winnersh, Lower Earley, Wokingham, Hurst, Sonning, Arborfield and Whitley Wood. They're real farmland from the map's own land cover (`tools/props/find_farms.mjs`), each with round hay bales and the backhoe parked in it.
  * The backhoe (`www/props/backhoe.glb`, `src/propVehicles.js`) does about 25 mph, has four-wheel drive and sounds like a diesel. A taken backhoe comes back to its field after eight minutes, once you're out of sight.
  * It can also be spawned from the developer menu, which has a "Take me to a farm" button too.
* **The bank manager's safe** (the supplied model): the Flapper One cracks it in 8 seconds for £3,000–7,000, and it's left standing open. Two stars.

Things to do indoors (v0.93):

* **Banks** (`src/bankJobs.js`):
  * **An account.** The cash machines and the tellers' windows take your cash in and pay it out. Money in the bank is safe: fines when you're busted and hospital bills only come out of the cash on you.
  * **A hold-up.** At a window with a weapon out, the teller empties the drawer (£600–1,800). It sets off two stars, and the window stays empty for 15 minutes.
  * **The vault.** At the strongroom door with a weapon, crack it: stay put for 20 seconds, for £14,000–26,000. It sets off three stars, and the vault stays empty for an hour.
  * The alarm goes straight to the police, who come to the bank. Staff put their hands up and customers get down.
* **Shops** (`src/shopping.js`): without a weapon out, the till serves you.
  * Food and drink restore health. Water and coffee also sober you up.
  * Two scratchcards: the £2 card pays back about 88p in the pound, with a £10,000 top prize; the £5 card about 92p, with a £50,000 top prize.
  * The till's menu still has the bare-handed robbery; with a weapon out, it's "Rob the till" as before.
* **Pubs:**
  * A jukebox in every pub. It plays the radio stations and stays off until you put it on.
  * The pub's chatter indoors.
  * Drink-driving: after a few pints, the wheel wanders under you.
* **Homes** (`src/homeLife.js`):
  * **Sleep.** At night you sleep until 07:00; by day you take a three-hour nap. You wake with full health, sober, and the game saves.
  * **Raid the fridge** for health back.
  * The radio is now off when you walk in.
* **Races:** a nitro press queued before the start no longer fires at the green light.

Audio mastering & more voices (v0.93):

* **Every song at the same loudness.** All 26 tracks are mastered in the files themselves to -14 LUFS, with true peaks held under -1 dBTP (`tools/audio/master_music.py`, two-pass loudnorm, linear where the track allows). Before, they ranged over 6 dB (-10.7 to -16.6 LUFS). Talk programmes are at -16 LUFS. The supplied copies are kept in `source-assets/supplied/radio-masters`.
* **Every sound effect calibrated.** `tools/audio/calibrate.py` meters each of the 280 loops and one-shots and writes the corrections to `src/audioCal.json`, which `audio.js` applies wherever a cue plays.
  * Loops are metered K-weighted; one-shots by their loudest 100 ms.
  * The variants of a cue are levelled to each other, and so are the cues of a family: the car engine banks (the four-cylinder was 4 dB louder than the V8), the tyre and road loops (wet road 14 dB over gravel), footsteps, impacts and car sounds.
* **One mix for the whole game.** Sound goes through separate buses: engine, effects, ambience, street voices, dialogue, a dry bus straight to the master, and radio. Each bus has a set level and its own Settings control. Everything ends in one limiter: the radio and story dialogue used to bypass it.
  * Dialogue ducks the world, and music ducks the street ambience.
  * The engine bus has its own compressor. Measured in game, full throttle had been 13 dB over idle and 7 dB over the radio; it now sits just under the music, with idle unchanged.
* **Voices levelled.** Short lines that came out quiet are brought back to -16 LUFS (`tools/audio/level_voices.py`).
* **Cal talks** (`src/playerVoice.js`, `www/data/vo/cal.json`, 59 lines in a young London street voice).
  * He reacts to the police coming, the chase going on, getting away or getting nicked.
  * He reacts to a race starting, a crash in it, and winning or losing.
  * He reacts to taking someone's car, robbing a till, someone squaring up and him putting them down, knocking someone over, and a heavy crash.
  * Only Cal is voiced: Leon stays quiet.
* **Staff and fighters are voiced.**
  * Shopkeepers say their greetings, the pleading, the refusals and the "not again" lines, and the voice matches the caption.
  * Bank tellers and the guard, pub bar staff and takeaway servers greet you at the counter.
  * Anyone who squares up to Cal taunts him. Brawl had been asking for these lines, but none existed until now.
* **Gaz introduces the Trap Daily songs**, which are now on United Road FM too.

Voice-overs & radio presenter:

The game is voiced. Every line is generated with Fish Audio's text-to-speech (model `s2.1-pro-free`), using voices
from its library picked for the accents in the script. The tool is `tools/audio/fish_vo.py`.

* **Chapter 1 is fully voiced, with no subtitles.** All 78 lines are recorded.
  * Dez: a young, cheeky South-East voice.
  * Kez: a young London street (MLE) voice.
  * Brian: a gritty older Cockney.
  * Smudge: deep and dry.
  * The six drop customers each have their own voice.
  * The police come over a band-passed, crushed radio.
  * Each line is performed to the script's direction. The delivery note ("flustered, cheerful", "whispering, jumpy" and so on) goes to the model as an S2 expression tag in square brackets, which steers how the line is said without being spoken.
  * Subtitles are gone from cutscenes and the HUD.
  * The phone's call screen shows who is speaking instead of the words.
  * A line shows as text only if its recording is missing or fails to load.
* **Lip sync.** Each recording has a mouth track: how open the mouth is, 25 times a second, measured from the speech band's level (`lipsync.json` beside the clips).
  * Dez's cow head has a hinged lower jaw that opens with his lines.
  * Brian, Smudge and the drop customers (the procedural people in `humans.js`) drop their jaw as they talk. The jaw opening rides in the second wound slot's spare channel, so no new vertex data is added.
  * People in the street move their mouths with whatever they say.
* **United Road FM has a presenter, Gaz.** Between songs he usually says what's coming next (three intros for each of the 15 songs). Before the intro he often has some chat:
  * one of 20 short British comedy bits (potholes, the M4, the meal deal, his nan unplugging the transmitter, someone who swears they saw a cow driving a hatchback through Whitley);
  * a station ident;
  * something about the moment: rain, sun, late night, the morning, or a police chase if you're wanted.
  * Links play through the station's levelling chain, and recent ones aren't repeated.
  * Skip (⏭ / R1) jumps straight to the song.
  * The pop-up card shows "Gaz on the mic".
* **People in the street talk.** On foot, now and then someone near you says something:
  * a hello as you pass;
  * a bit of a phone call or a mutter to themselves;
  * a grumble about the rain;
  * during Chapter 1, a double take at the cow.
* **People react out loud** when honked at, bumped, knocked down or caught near gunfire. Voices are matched to the speaker's sex, and 182 lines are spread over thirteen voices (v0.72 added a young Englishman, an older Scot, a Scottish woman, an Irish woman and a Northern woman).
* **Green County News (v0.72), a rolling news station on the wheel.** Made with model `s3-pro`.
  * Alan Whitlock, a dry British broadcast anchor, reads silly local headlines: the listed pothole on the Oxford Road, the Caversham Bridge swan, Bracknell's roundabout to reach the other roundabouts, and so on. He also covers the weather when it's raining, sunny or late at night.
  * He hands over to Danny Rourke, a fast South London crime reporter, for the crime round-up: the Earley gnome-theft ring, the 12 mph ice cream van chase, the Woodley loft grow found by its frost-free roof, and more.
  * **Your crimes make the news.** A car-jacking, a till robbery, a hit and run, or a killing and the manhunt after it are reported in the next bulletin. So is how the chase ended: you got away, were arrested, or ended up in hospital. A crime is slotted in next if you're already listening.
  * The same reports also play as a news flash between songs on United Road FM.
  * There are 71 clips in all: 18 stories, 14 crime reports, 20 reactive reports, plus openers, hand-overs, sign-offs and weather.
* **Talking History (v0.72): four podcast episodes on the wheel.** Dr Edmund Hale, a calm British documentary voice, on the gruesome side of Henry VIII:
  * *The Rotting King*: the 1536 jousting fall, the leg ulcer and the winch.
  * *Divorced, Beheaded, Died*: the six wives.
  * *Boiled, Hacked and Spiked*: Richard Roose boiled at Smithfield, Margaret Pole, Cromwell, and the heads on London Bridge.
  * *Blood at Reading Abbey*: the last abbot hanged, drawn and quartered at his own gateway, and the king's death and burial at Windsor.
  * Each episode is about five minutes. Legends (the Flanders mare, Margaret Pole fleeing the block, the dogs at Syon) are flagged as legends.
  * Like the talk station, it picks up where you left off, and ⏭ goes to the next episode.
* **The police are voiced in a pursuit.** You hear the loudhailer from the nearest police car ("Driver of the vehicle, pull over now!") and officers shouting on foot ("Stop! Police!"). In your car, a scanner crackles with their radio now and then.
* **Files:**
  * The scripts are `www/data/vo/chapter1_opening.json`, `radio_dj.json`, `barks.json`, `news.json` and `history.json`. The episodes are in `www/radio/history/`, and the news clips in `www/audio/news/`.
  * The clips are mono 64 kb/s MP3s, trimmed and levelled to -16 LUFS: about 10 MB in all.
  * To make the lines again, run `python3 tools/audio/fish_vo.py chapter1|radio|barks|news|history [--force] [--only ID,...]`. It needs `FISH_API_KEY`, or a proxy that adds the key.
  * Tests: `voices.test.mjs`, `chapter1.test.mjs`, `calibrated-lamps.test.mjs`, `building-seat.test.mjs`, and `race-swept-dt.test.mjs`.

## New in v0.68.0

Buildings:

* **No building sunk into the ground.** Across whole tiles (Reading's centre among them), the map's building bases
  sat on a different height datum from the terrain, about 3.6 m low, so buildings were drawn with their doors and
  ground floors underground. Each building is now seated on the ground as drawn:
  * one buried on every side comes up to the middle of the ground around it;
  * every wall reaches down below the lowest ground, so there's no gap under a wall on a slope;
  * on a hillside, the ground against the uphill wall is cut down to the floor and banks back up a metre out (only
    the ground you see, at most 1.2 m).

  Measured over every building on the map (86,400) with `tools/test/buildingGround.mjs`:

  | | Before | After |
  |---|---|---|
  | Buried on every side | 4,711 (3,717 by more than 1 m, worst 6.9 m) | 0 |
  | Buried on the uphill side by more than 0.5 m | 2,850 | 1,704 |
* **Windows don't flare.** Seen along a street, glass flared white: the renderer reflected the bright sky at nearly
  full strength at a glancing angle, and the shader added its own sky reflection on top. Both are now held down when
  a window is seen side-on, where it would really reflect the street and the buildings opposite. Looking level,
  windows mirror less of the sky (18% where it was 45%). The glass is a touch less mirror-smooth, so the sun's glint
  is about 25 times less intense and spreads slightly instead of flashing.
* **No more green cubes.** Garden shrubs are rounded, lumpy bushes (two per shrub, about 24 triangles each) instead
  of two boxes. Hedges have sides that lean in, bevelled top edges and a top that wanders a few centimetres, like
  clipped privet instead of a box wall.

## New in v0.67.0

Racing:

* **Rivals brake like drivers.** They used to look 8 m down the road and stand on the brakes at the last moment,
  peaking at 1.7 g, so you went into the back of them. They now look 120 m ahead, slow for each corner at a
  comfortable 0.5 g, and press the brake pedal progressively. Their brake lights come on earlier and stay on. Over the
  six races (`tools/racing/rivalBraking.mjs`):
  * peak braking 1.7 g → about 0.95 g;
  * time braking harder than 0.6 g 89 s → 36 s;
  * sudden brake stabs 174 → 0;
  * lap times no slower.
* **The racing line, your way:** Menu → Settings → **Racing line**:
  * **Full**: arrows all the way round;
  * **Corners**: only the bends, the braking zones and the 40 m leading into them;
  * **Off**.

  The arrows are bigger and brighter and reach 200 m ahead (150 m before). They're green where you can stay flat out,
  amber to lift and red to brake.
* **A touch isn't a crash:**
  * a rival's knock no longer switches your stability control off for a second (that's for the police's PIT
    manoeuvre), so a tap doesn't snap the car sideways;
  * rubbing doors with a rival scrapes off a third as much speed;
  * a wall takes 30% less in a race.
* **A cockpit view for racing:**
  * in a race, the driver's-seat view sits 15 cm nearer the windscreen (10 in a 4x4) and looks almost level, with
    the road filling the middle of the screen, the top of the wheel and the dials along the bottom, and a slightly
    wider view;
  * every sports and everyday cabin has a lower dash and wheel, in free roam too.

  The low supercars (the F40 and the Lambo) gain the most.

## New in v0.66.0

* **Engines don't whine any more.** Pulling away in first gear sounded windy and whiny in every car, for three
  reasons:
  * the engine recordings were sped up as much as 2.1x as the revs climbed (the V8 sports cars' recordings stop at
    3,400 rpm, so past that it was all stretch);
  * the engine's tone filter opened right up to the hiss;
  * a rush-of-wind layer came in from 40 mph.

  Now the sound climbs through the recordings more slowly than the engine revs, it's never sped up past 1.45x, the
  tone is darker, and the wind starts at 55 mph at a third of its level. Passing traffic is no longer sped up past
  1.5x either. `tools/audio/engine_sim.py` renders a first-gear pull offline to check it: the sports V8's brightness
  (its spectral centroid) fell from about 2,800 Hz to 2,100 Hz.
* **Cars sound different from each other.** Every everyday car shared one engine voice. Now each kind has its own
  pitch, tone and loudness (`src/engineVoice.js`):
  * a city car and a hatchback higher and thinner;
  * a saloon in the middle and an estate a touch lower;
  * an SUV, pickup or van deeper and darker;
  * a taxi lower and gruffer.
* **The supplied sound packs** (`source-assets/supplied/audio`, in `www/sfx/pack`):
  * the key turns before every engine start, and Dez's old banger doesn't always catch first time;
  * a stall when your engine dies, and a quick rev for some throttle blips;
  * the handbrake lever when you pull it on the move, and a tyre screech as a skid starts;
  * a heavy collision on big crashes;
  * a wet road's hiss under the tyres in the rain, and stones off the tarmac;
  * a petrol station's forecourt hum;
  * a trackside crowd at a race's start and finish, and sounds for the wrong-way warning and for losing a place.

  Their notes say they were made with an AI sound generator; the engines themselves stay on the game's real
  recordings.
* **Lights on the lamps.** On every imported car (the car pack, the real cars, the sports cars and the new
  supercars), the head, tail and brake light glows were placed from the hand-built cars' layout. So they floated up
  to 35 cm off the lamps: in front of them, above or below, or out past the corners. Each car's lamps are now
  measured from its own model when it loads (`src/lampMeasure.js`), and the glows, the headlight beams and the red
  glow behind a braking car all come from there.
* **Car shadows.** The soft shadow under each car was a rounded box, 6% longer and 18% wider than the car, whose
  square dark ends showed past the bumpers. It's now a soft oval the car's own length, darkest under the middle and
  at the tyres.

## New in v0.65.0

* **New cars**, from the models you sent:
  * a **Ferrari F40** (twin-turbo, rear drive, light);
  * a **Lamborghini-style wedge** (four-wheel drive);
  * a **Jeep Renegade** in its own texture.
  The supercars are on the race grids and in the phone's race garage, and turn up rarely in traffic. The Renegade is
  a common sight. Dev → Vehicles has all three under Racing & sports cars.
* **The Maserati is retired** from traffic, the race grids and the garage. Its source is a rough model of half a
  car, and it couldn't be made whole. The F40 takes its place. A Maserati in a saved game still loads.
* **Racing is easier.** In a race your car has 10% more grip, and the wheel turns a fifth quicker at speed. The
  stability control no longer holds the car well short of the turn you ask for at racing speeds (it allowed 56% of
  it at 100 km/h and 39% at 140). Turning 45° at 100 km/h now takes about 8% less time, and no car spins in the
  handling tests. Free-roam driving is unchanged. The AI racers don't get the extra grip.
* **Real furniture in the homes.** The CouchSet sofas and armchair are in each room's upholstery colour, and the
  L-shaped sofa is built from them. One home in three has the black leather armchair. Homes also get the Cozy pack's
  coffee table, tripod floor lamp and potted plant.
* **Better wheelie bins.** Every wheelie bin in the streets is now the supplied model, with a tapered body, lid,
  handle and wheels (about 100 triangles) instead of three boxes.
* **Everything you've sent is archived** in `source-assets/supplied/` (cars, characters, furniture, props), with an
  index of what each file is and whether it's in the game. Not used, and why:
  * the open-door Ferrari: its doors and bonnet are modelled open;
  * the Demon: a monster;
  * the rat: a static mesh; the game's rats are animated;
  * the base man rig: plainer than the game's people;
  * the low-poly people and the Nissan GT-R: Maya and 3ds Max files only;
  * the campfire: nowhere in the map has one yet.

## New in v0.64.0

The radio, rebuilt along the lines of GTA's:

* **A station wheel.** Five slots round a ring: United Road FM (every song), Red Remix Radio (the remixes and
  trap), Terrace FM (the anthems), Green County Talk, and Off. Each has its own colour and a short label. The middle
  of the ring names the station you're pointing at and what it plays. Beside it you get the song now playing, how
  far into it you are, the volume, and skip and pause.
* **Controller, as in GTA:**
  * tap the D-pad's **left** for the next station;
  * **hold** it and the wheel opens, point either stick at a station, and let go to tune;
  * in the wheel, **up and down** set the volume, **L1/R1** skip a song, **Cross** tunes and **Circle** closes.
  * Touch: drag round the ring or tap a station. Keyboard: **U** opens the wheel, **[ ]** change station, **↑↓**
    set the volume.
* **Even volume.** Every song was measured (EBU R128 loudness, `ffmpeg`) and set to the same level, -14 LUFS (talk
  -15). The gain is now applied in Web Audio, so a quiet song really is turned up: the media element's volume
  can't go above 100%, so the quieter songs used to stay quiet. The sound then goes through a broadcast-style
  compressor and limiter, as a real station's does. Measured through the radio over each track:
  * the gap between the loudest and quietest songs is 2.7 dB (it was 5.2);
  * a song's quiet and loud passages are 3.7 dB apart (they were 6.7).
* **Volume** (0–100% in steps of 10) is kept between sessions.
* Every music station plays live in its own shuffled order. The fades, the ducking under the story, the
  now-playing card (in the station's colour) and the memory of your last station all carry on from v0.63.

## New in v0.63.0

* **Chapter 1 is in the game**: Grok's first story mission, "Just a Few Weeks" (below), merged with this release.
  Walk into the yellow **D** at The Shepherd's Crook in Woodley to start it.
* **Every road checked and flattened.** All 2,806 tiles with roads were built as the game builds them and every
  drivable road sampled every 2 m (`tools/test/roadClearance.mjs`, results in `perf/roads/after`). Before → after, over
  the whole map:
  * ground poking up through the road ("boulders"): 3,831 points, up to 5.1 m → 6, at most 0.23 m. The ground is now
    cut just under every road surface;
  * missing road surface: 2,932 → 0;
  * bumps and steps in the road: 574, up to 3.3 m → 378, at most 0.72 m (half are under 0.16 m). The big ones were
    one long triangle of road joining two levels, such as Oxford Road's end at its bridge over the IDR, the IDR under
    Castle Hill and Windrush roundabouts, and the IDR just before the Castle Hill bridge. These are now split into
    small pieces, each on its own road;
  * solid things in the carriageway: 32 → 23, mostly at bridge ends.
  * On the race routes: no gaps and nothing solid in the way. The few points left are small bumps on Reading,
    Bracknell and Wokingham. What remains near the routes is service roads that the map runs under buildings, off the
    race line.
* **Dropping off the road edge doesn't make the car jolt.** With some wheels on the road and some on the grass, the
  car used to be snapped between the two levels every frame, so it shook. It now falls off a drop, takes a small step
  up over a few frames, and its pitch and roll ease to the ground.
* **A better radio:**
  * United Road FM plays live, in a shuffled order. It keeps playing while you're out of the car, so you tune in
    mid-song. Green County Talk still picks up where you left it.
  * The sound fades in and out when you tune, skip or get in and out, instead of cutting.
  * It ducks under the story's voices, phone calls and cutscenes.
  * A card shows the station and song when one starts or you get in (hidden in races and cutscenes).
  * **[** and **]** change station without opening the wheel. The wheel shows the time into the song.
  * Your volume is kept, and a car you haven't used yet starts on the last station you chose.

## New in v0.62.1

More work on every car's cabin and the view from the driver's seat:

* **Slim, dark windscreen pillars.** The A pillars beside the windscreen were wide and pale. Lit by the sky, they made
  a bright band across the view into every left-hand bend. They're now a third slimmer and in the dash's dark trim.
* **New instruments.** The cluster and the centre screen are drawn at twice the resolution, sharp on a phone. The
  dials have graded faces, chrome bezels, major and minor ticks with numbers and a redline. The needles glow, with a
  lit sweep behind them. Between the dials sit a large digital speed, the gear in a ring, and fuel and temperature
  bars. There's a flashing shift light near the redline, and an engine warning lamp when the car is badly damaged.
* **Dashboards with texture.** Soft-touch tops and doors have a fine pebble grain and a slow mottle, so the
  moulding reads instead of a flat black slab. A stitched seam runs along the front of the dash, in red on the sport
  interiors. The darkest dash colours are lifted a little so their shape shows.
* **Vans and 4x4s:** the view tips down a little more from the higher seat, so the wheel and dials stay in shot.

## New in v0.62.0

* **A clear windscreen from the driver's seat.** The windscreen layer is now only the rain on it. In dry weather, and
  in any race, nothing sits between you and the road. Before, a faint sheet over the whole view greyed it and took
  about a seventh off its contrast. The dashboard top is matte now, so it no longer throws a glossy sheen at shallow
  angles.
* **Better hands and arms in the cabin.** Each finger is a tapered tube with knuckles, curled round the rim, with the
  index finger beside the thumb on both hands; the old build had it on the wrong side of one. The palm and back of
  the hand are shaped, the thumb has two joints, and the knuckles run across the back. The arms are smooth (28 sides,
  not 16) with a forearm muscle and the sleeve's slack.
* **Cars are twice as hard to blow up.** Crashes wear the engine half as fast, and it takes twice as many rounds into
  the bonnet to set a car going: fourteen from a pistol, eight for a motorbike. A car dented all round smokes only
  when badly smashed (3.6 of 4), and for sixteen seconds rather than eight before it catches.
* **Crashing in a race doesn't wreck the car.** In a race the dents are only for show. There's no pull on the
  steering, no lost power and no extra drag, no engine wear, and no car catches fire. In the open world, damage works
  as before.
* **Things break more easily and slow you less.** Lamp posts, telegraph poles, pillar boxes, garden walls, young
  trees, benches, fences and hedges give way at lower speeds and cost less speed going through. In a race they break
  at seven-tenths of that speed and cost half the speed again. Mature trees still stop you.
  (`src/breakSpec.js`, `tools/test/unit/race-damage.test.mjs`)

## New in v0.61.3

* **Races keep the road in view.** The race bar (position, lap, time, checkpoint) is one slim strip beside the minimap
  instead of a big banner across the top middle; the split times and the slipstream meter sit just under it; the
  countdown, start lights, nitro button and wrong-way sign are smaller; the clock, road name, radio button and feed are
  put away during a race, and the sat nav shrinks to one short line.
* **Brakes that suit the speed**: a dab at low speed slows the car rather than snatching it to a stop (about 0.65 g at
  10 mph, full braking from 30 mph), and from high speed they bite much harder than before (about 2.4 g at the start
  of a stop from 130 mph, 20% shorter stops from there); the touch brake pedal bites at once and builds to full over a
  quarter of a second, so a tap slows and a press stops.
* **A handbrake that brings the tail round every time**: it drags less, so the car keeps the speed to swing on and
  steering a moment after pulling it still turns the car; the swing is held to about 100° a second, so every car comes
  round the corner the same way instead of the light ones spinning; and the stability assists ease back in over half a
  second after you let go, so the slide isn't snapped straight.
* **A higher chase camera in races**: the Chase and Far chase views rise behind the car and look down the road over its
  roof (not the High view's look down from above), easing in as the race starts and back out when it ends.

## New in v0.61.2

* **High is now 2K at 30 fps** (1440p, or the screen's own resolution where that's less; it was up to 4K).
* **The race benchmark on screen**: Dev → Quick → *Race benchmark + GPU timing* drives three passes on its own (parked,
  30 mph, 70 mph with nitro, about a minute and a half), then shows each pass's average and worst frame, 1% low, main
  thread and GPU time, draw calls, and the costliest GPU passes by name, right there in Dev → Quick (kept across a
  restart). A screenshot of it is the phone's own measurement to tune the frame rates against.

## New in v0.61.1

* **The shader preload is gone, and so is the loading screen.** v0.60's preload showed every hidden effect and built
  its shaders before play; together with the loading screen holding back every frame until it was done, the GPU was
  made to build a few hundred pipelines in one go, which on WebGPU could get the GPU process killed (a black or frozen
  screen, then a reload onto WebGL2). Loading is as it was up to v0.59: a line of text until the ground is in, then the
  world as it streams, the shaders built in the background while the game keeps drawing.
* **Graphics quality in Dev → Quick** (Auto / Low / Medium / High, and the renderer: WebGPU or WebGL2). A renderer you
  choose there is kept across updates.
* **WebGPU stays the default, with a safety net**: a lost GPU device, or repeated WebGPU errors, are recorded (the last
  one shows in Dev → Quick) and send the game to WebGL2 for that release instead of leaving the screen blank.

## New in v0.61

Smoothness and loading: the lag since v0.60, and the stutters at racing speed. Measured on the race benchmark
(Dev → Race benchmark, `tools/perf/racebench.js`) and the WebGPU load test; the figures are in
`docs/perf/REPORT-v0.61.md`, each labelled with where it came from.

* **The WebGPU fallback is remembered per release.** It was stored under a key fixed at 0.6.0, so after one WebGPU
  failure a phone stayed on WebGL2 for good, every version after it (v0.59 included). Each release now tries WebGPU
  again. (v0.61.0 also rebuilt the shader warm-up; v0.61.1 takes the v0.60 preload out altogether, above.)
* **No shader builds as the town streams in.** three.js gave every instanced mesh its own shader (its uniform buffer's
  name carries the mesh's id), so each tile's trees, trunks, bushes and lamps needed new GPU pipelines the moment it
  arrived, a stall per tile, more the faster you drove, and re-sent all their matrices to the GPU every frame. The
  tiles' instanced meshes, every car model and the riders now take their matrices as vertex attributes: one shader each,
  shared by every tile and every car, the matrices sent only when they change. (The 89 KB car shader was being built once
  per car model; now once.)
* **Shop signs**: after the first upload, only the rows of the 2048 x 4096 sign atlas painted since go to the GPU
  (copied in on the GPU), not the whole 32 MB canvas for every tile that streamed in.
* **Race screen**: the race bar and figures are written only when they change (no style and layout pass every frame);
  the full-screen speed lines, nitro edge, tow tint and checkpoint flash are taken out of the page while clear (a
  transparent layer over the game is still composited every frame); the race bar casts its shadow per segment instead of
  a filter re-rasterised as the clock ticked; the speed lines are drawn from one pre-drawn streak (no gradient objects
  made every frame); the minimap's size comes from a ResizeObserver (no forced layout each frame).
* **Minimap**: its cached map is redrawn for new map data only when a tile it was missing comes in, and the ring of
  tiles beyond it is fetched ahead.
* **Quieter streets**: half as many people out, and no more running commentary (the corner feed's 999 calls, units
  responding, paramedics, fire crews, recovery trucks, explosions and police tactics; the TV ticker keeps to the local
  headlines). Your own taxi's messages and the wanted banners stay.
* The version shown in perf logs is the real one (it was stuck at 0.6.0).

## New in v0.60.1

* **The ground is back**: in v0.60.0 the terrain, the roads, the pavements and the road markings all drew solid
  black (on phones and in the browser alike). The settling snow read the surface's normal from inside the same
  shader that builds it, before it had been worked out; it now reads the mesh's own normal (`src/materials.js`).
  Snow still settles on whatever faces the sky.

## New in v0.60

Weather, loading and smoothness. This release also takes in Grok's v0.59 roads and railways update (below) and
the car cabins work.

* **Thunderstorms.** A new storm weather: near-black towering cloud, a downpour, gusts and lightning every few
  seconds to a minute. Each strike flickers with two to four return strokes. The flash lights the sky, the cloud deck
  from inside (strongest towards the strike), the fog and the whole street, more so at night. A strike that comes to
  ground within sight is drawn as a forked bolt. Thunder follows at the speed of sound: a crack and roll when the
  strike is near, a long low grumble from far off. It is panned to where the strike was, muffled indoors, and gives a
  rumble on the controller for near strikes (`src/skyFx.js`; the thunder is synthesised, so no sample is needed).
* **Snow.** Thousands of drifting, tumbling flakes, lit by the street lamps at night and kept off by roofs and
  canopies. It settles over about forty game minutes on the ground, pavements, roofs, wall tops, hedges, trees and
  grass, while traffic churns the roads to grey slush. It thaws in sunshine and rain and leaves the streets wet.
  Cars have about a third less grip on snow, fewer people go out, and the phone and TV forecasts read near freezing.
* **Fog.** A thick fog state with a few hundred metres' visibility; the sky closes over to a white-grey ceiling.
* **Shooting stars** on clear, dark nights.
* Rain is easier to see by day. Drivers, you included, put their headlights on in snow and fog as well as rain.
* **Dev → World**: the new weathers are in the Weather row. New rows: Snow lying (none / dusting / deep) and Sky
  (call a lightning strike now, or a shooting star).
* **Loading screen.** It shows a progress bar and what is loading: the map, the roads, the graphics, the streets
  around you, then the shaders. It stays up until all of that is ready, so the half-built town never shows.
* **No more first-time stutters.** Behind the loading screen, every effect that only appears later is drawn once so
  its shader is built in advance: rain, snow, lightning, fire and smoke, sparks, the race line and gates, drones and
  drone-race gates (`src/prewarm.js`). Before this, the first shower, race or drone flight caused a visible stall.
* **Frame rate.** In fog, snow and heavy rain the camera's far plane comes in to the visibility, so streets hidden in
  the murk are not drawn. Snow shading is skipped altogether when no snow is lying. The rain and snow particle
  counts scale with the graphics setting.
* **Controller.** With a DualShock or DualSense in use, the touch sticks and buttons are now hidden while flying the
  drone and fishing too, as they already were on foot and driving. The top row stays. Touch the screen to bring the
  controls back.
## Chapter 1 (Grok's v0.60 story branch)

**Chapter 1: "Just a Few Weeks"**, the opening story chapter (brief: `docs/prompts/chapter1-opening-scene.md`).
The game still starts in free roam and nothing nags you: Chapter 1 is optional and starts only when you walk into
the yellow **D** marker at the door of The Shepherd's Crook pub (Woodley). Blue **?** markers mark the optional side
quests (Gone Fishin' at South Lake, Street Racer in Woodley). All markers show on the minimap and the Road Atlas, hide
while another mission runs, go once that mission is done, and can be hidden from the dev menu.

* **Part 1 · Last Orders.** A letterboxed cutscene in the pub: Dez trips with three pints over Terry, and Brian
  sacks him. Hold F (or the skip chip) to skip. Kez then rings: answer through the phone (a new Contacts and Messages
  app, with a call screen that shows a timer and subtitles). Dez's basic car (a tired hatchback, the `banger` tune:
  slower, softer and with less grip than anything else) waits at the kerb. Drive to Northumberland Avenue in Whitley
  and go inside to meet Smudge at his kitchen table. He slides the bag across.
* **Part 2 · Six Drops**, each 1 to 3 minutes' drive from the last, with the day moving on as you go:
  1. Dawlish Road (sunny, late morning): an easy handover.
  2. Gillette Way (sunny afternoon): **timed**, 2:30. Late is allowed, but the customer moans.
  3. Lincoln Road, round the back on Surrey Road (overcast): **stealth**. Park out the front and Kez texts a warning.
  4. Whitley Street (light rain turning to steady rain, then dusk): **traffic**, with the roads busier.
  5. The corner shop on Upper Redlands Road (night): **redirect**. Kez rings and moves you to the Christchurch
     Green bus stop.
  6. Stanhope Road (night, rain): **busted**. A police car rolls up as the bag changes hands.
* **Part 3 · the chase**, fully scripted, with no pursuit AI. Car 1 sets off right behind you. After a short
  breather, car 2 cuts in from a side road ahead. Car 3 joins from another road, and three cars press for 20 s.
  Then you lose them: either keep 110 m clear for 5 s, or reach a back lane or garage block (Stanhope back lane,
  the Hexham Road garages, the Windermere Road back lane) with them 10 m off your bumper. The cars rubber-band
  gently and are capped at just over the banger's top speed. They hold back rather than ram, keep left, and wait at
  the mouth of their side road until you've gone by. You are busted if you stop with one on you for 4.5 s, or with
  two boxing you in for 3 s. All of this tuning lives in `www/data/story/chapter1_opening.json` (`chase.tuning`).
  A failed attempt restarts the chase from Stanhope Road.
* **The end.** Kez rings back, then fade, save, the CHAPTER 1 / "Just a Few Weeks" title card, and back to free roam,
  where the clock and weather are your own again.
* **Weather timeline.** Story progress drives the weather, not the clock: sunny → overcast → light rain → steady
  rain → dusk → night. Each stage blends the sky, light, rain and wet roads over about 20 s, and the clock is slowed
  for the chapter (`weather` in the chapter data).
* **Data-driven.** Missions, steps, drops, lines, weather stages, markers, chase spawn roads and escape zones are all
  in `www/data/story/chapter1_opening.json`. The pub is added as a story site in `www/data/story/sites.json`.
* **Voice.** The full script is exported as `www/data/vo/chapter1_opening.json` and `.md` (78 lines with speaker,
  voice profile, delivery notes and scene; `tools/story/build_vo.mjs`). **No audio ships**: a line plays
  `www/audio/vo/<id>.mp3` only if it's listed in `www/audio/vo/index.json` (empty for now). Otherwise its subtitle
  shows for a time worked out from its length.
* **Saves.** A save stores the chapter's state (not started / step / done), its checkpoint, Kez's texts, the hidden
  markers and the chase attempts. A save made mid-chapter resumes at the last checkpoint.
* **Dev menu → Story.** Jump to free roam, any scene or part, each drop, each chase beat (1–5) and the final call. Set
  any weather stage, show or hide markers, and teleport to or force-start any marker. URL: `?story=<step>`, for
  example `?story=d4` or `?story=chase:4`.
* **Tests.** `tools/test/unit/chapter1.test.mjs` covers markers and free roam, step and drop order, drop spacing on
  the real road network, chase beats, escape and bust, the weather timeline, VO export integrity and the subtitle
  fallback. `tools/story/sim.mjs` drives the real road network and car physics with a bot (`drives` gives drive times;
  `chase` runs bot attempts).

What's simplified:
* Dez's cow head is a mask fitted over the hero rig.
* Brian, Terry, Smudge and the customers are the game's procedural people.
* The wipers don't animate.
* The side quests are thin wrappers over the existing fishing and racing.
* The police follow authored entry routes and then your own trail, not hand-made splines.
* There are no voice recordings.

## New in v0.59

The v0.58 still-to-do list, checked with the same whole-map audit (`tools/test/mapAudit.mjs`, every one of the
3,730 tiles through the real tile worker) and new unit tests in `tools/test/unit/roads-v059.test.mjs`.

| Audit (whole map)                          | v0.58  | v0.59  |
|--------------------------------------------|-------:|-------:|
| Rail links over 40 m                       | 4      | 0      |
| Bus stop issues (far from / no road)       | 17     | 0      |
| Roads buried > 12 cm (of 1.93 M samples)   | 120    | 56     |
| Track bed floating                         | 44     | 9      |
| Track bed buried                           | 4      | 0      |
| Buildings reaching into a carriageway      | 1,665  | 1,055  |
| Train path > 3 m off the drawn rails (5 m samples, all lines, both ways; worst) | 155 (6.4 m) | 20 (5.8 m) |
| Decks buried / rail steps / split bridges  | 1 / 0 / 0 | 1 / 0 / 0 |

* **No long rail links.** `tools/rail/build_rail.mjs` now fills the bridge spans the tiles leave without track with
  points at most 8 m apart, heights eased along the span, rather than one long chord. Lines keep their lengths and
  every station stays where it was.
* **Trains run on the drawn rails.** Each line's running tracks are now read from the drawn track beside it every
  10 m: the line's own track is followed from one reading to the next, the other track of the pair lies 2.6–5.5 m
  from it, and where no second track is drawn both directions share the line's own (no more running on the grass
  between pairs). Each offset is then checked against the drawn rails through crossovers and gaps, and moved to the
  nearest drawn track. Samples over 3 m off: GWML main 81 → 18 (single samples where the path switches tracks at
  a crossover), relief 69 → 0, Basingstoke 5 → 2.
* **The track bed carries both levels of line at Reading.** Where two lines at different heights run within reach
  of each other, the ground on the track is the bed of the line it lies under, and an embankment is no longer
  stopped by a road's cut band a few metres away. The bed is at least 8 m wide wherever the trains run.
* **Bus stops stand at a kerb.** A stop more than 12 m behind its road is moved to the kerb (this kerb, then the
  other, spaced 6 m from other flags, and never onto any road surface, bus-only lanes included); its shelter
  stands 1.6 m behind it. The two Microsoft Campus stops, with no road within 60 m and no route calling, are
  dropped (no flag, shelter or sign).
* **Fewer buried roads.** A road passing under a railway bridge (Culver Lane, Earley) is no longer buried by the
  ground the railway keeps, and between a road in a cutting and one at street level beside it (the Inner
  Distribution Road) the verge goes with the nearer road.
* **Buildings and roads.** Real buildings are never moved or removed. Instead, `tools/roads/widths.mjs` narrows the
  carriageway (OSM's default width for many service roads and streets) where a building footprint stands inside
  it, to clear it by 15 cm. It never goes below 3.0 m (service), 4.2 m (residential, unclassified, living street)
  or 5.5 m (tertiary), and never takes more than 1.4 m off. That narrows 614 roads (`www/world/widths.json`,
  applied at load). The 1,023 left are genuine overlaps: a road the map runs through or under a building (archways,
  canopies, carports, covered yards), where trimming would leave no road at all.
* **Shepherd's Hill.** The buff tactile squares on the merged road are gone (no landings on the moved lanes, whose
  kerbs no longer meet the drawn pavement), and neither lane has a footway on the side facing the other.

Still to do: 56 slightly buried road samples (mostly the Inner Distribution Road against its retaining walls, where
the 4 m terrain grid can't hold both levels), 1 buried deck sample, 9 floating track-bed points where a road passes
under the railway and the map has no rail bridge deck, 1,055 genuine building/road overlaps, a few grass patches
showing through the merged Shepherd's Hill road, and the road-surface height check moved from 1,597 to 1,628
mismatches (of 1.2 M samples).

## New in v0.58

Roads, bridges and railways across the whole map, checked by a new scripted audit of every tile
(`tools/test/mapAudit.mjs`, running the real tile worker; unit tests in `tools/test/unit/roads-v058.test.mjs`).
Counts are before → after over all 3,730 tiles. (There was no v0.57: this follows v0.56.)

* **Shepherd's Hill, Woodley (A4 over the railway by The Shepherds House) is one two-lane road.** The map has the
  road as two one-lane one-way bridges side by side, so the game drew two narrow decks and split the road in two.
  On load, `mergeSplitBridges` (`src/roadProfile.js`) now puts both lanes side by side on one deck along their
  shared centre line, at one height. The approaches move with them and meet the roundabouts, which stay put. The
  tile worker removes the old surfaces and footways and draws a single deck. The rule is general (a pair of
  one-lane one-way bridges with the same name or ref, running opposite ways within 40 m), and Shepherd's Hill is
  the only pair on the map. Split bridge pairs: 1 → 0.
* **Nothing stands in a road.** Fence, wall and hedge lines, front-garden boundaries and their shrubs, planting,
  street lamps and parked-car places are now kept out of the carriageways the network has, as well as out of the
  tile's road polygons. Lamps are moved back behind the kerb, and barrier lines are cut where they cross a road.
  Blockers: 42,092 → 1,665. That is hedges 2,031 → 0, fences 1,836 → 0, garden walls 1,618 → 0, walls 80 → 0,
  parked cars 33,906 → 0, bushes 952 → 0 and shrubs 4 → 0. Lamps, trees, poles, bins, benches, pillar boxes and
  piers were already at 0.
* **Bridge decks are never buried.** The ground under a road deck is kept below it, out to one grid step past
  each end. A point on a carriageway is no longer held up by a higher road passing within a grid step of it.
  Decks buried in the ground: 135 → 1 samples. Roads buried by more than 12 cm: 304 → 120 samples (of 1.93 M).
* **Track without steps.** `tools/rail/build_rail.mjs` now holds every line's profile to 1 in 40 (the dips the
  terrain model left near Reading are filled), then restores the clearance over roads. `www/world/rail.json` was
  rebuilt; only heights changed, and the stations stay where they were. Rail steps steeper than 5%: 30 → 0. Every
  service still runs its full length and stops at every station.

Still to do: 4 long rail links (bridge spans of 43–68 m joined by straight chords), 17 bus stops more than 13 m
from their road or with no road nearby, 1,665 building outlines reaching into a carriageway (mostly service roads,
and buildings aren't moved), 120 slightly buried road samples, 1 buried deck sample, and 44 floating plus 4 buried
track-bed points, all near Reading station.

## New in v0.56

* **Drone races**: phone → Kestrel Fly → Drone races (or Dev → Races). You and four AI drones round a course of
  gates in the sky down the real streets of a town: neon ring and square gates between the houses, rooftop climbs,
  high rings, short tunnels of rings. Street circuits round each town (laps) and rooftop runs to the next town (point
  to point). Countdown on the pads in the road, the next gate lit cyan with its number (the one after magenta), a
  marker on it (an arrow at the screen edge when it's behind you), clip a frame and you bounce off it, ↺ puts you
  back at the last gate, splits, results and prize money.
* **The drone, rebuilt**: a rounded fuselage, swept folding arms, motor pods, curved props that blur into discs, a
  gimbal camera; red (left) and green (right) navigation lights flashing in flight and white strobes, which stay a
  visible point of light far off in the night sky.
* **Third-person drone view fixed**: the gun crosshair no longer shows while you fly; instead brackets mark where
  the drone's camera is pointing and a flight-path marker where it's heading. The camera follows more smoothly and
  pulls back with speed.
* **Car race events, Forza Horizon style**: alongside the six street races, a circuit round each town, a sprint
  from each town to the next, quarter-mile drag races (standing start, three rivals) and time attacks (just you
  against gold, silver and bronze times). The Races app lists them by type. Checkpoints have a glowing arch over the
  road with their number on top.

## New in v0.55 (racing polish, Grok)

Racing, polished rather than rebuilt: the same six races, your own races from the map, the same cars and physics,
with the rough edges taken off (`src/raceFeel.js` holds the small helpers, all unit-tested in
`tools/test/unit/race-feel.test.mjs`).

* **Steering that's calmer in the hand** (`src/input.js`): tilt goes through a 1-euro filter (no sensor jitter while
  you hold the phone still, no lag when you swing it) and a light curve with a deadzone; the pad's stick gets a gentle
  curve and a short filter, so small corrections are small and the edge is still full lock.
* **Handling** (`src/carPhysics.js`): let go of the handbrake and the rear grips again over a third of a second
  instead of snapping straight (handbrake turns flow into a slide and out of it); handbrake with the throttle on drags
  less, so you can carry a bit of drift. Glancing a wall now slides you along it and you keep your speed (in the unit
  harness, a 17° scrape at 100 km/h is still doing 27.9 of 28 m/s after 1.5 s, was 25.5; at 34°, 20.0, was 15.8) while a square hit still stops you.
* **Rivals** (`src/racing.js`): their wheel is eased like a driver's hands (a third to a half less steering twitch over
  a lap in the bench, `tools/racing/bench.mjs`), overtakes stay on the road instead of running out to the kerb and verge, and the catch-up / lift is a smooth
  curve capped at 5% either way.
* **Checkpoints that never miss**: a gate counts when you cross its line anywhere across the road, at any speed (a
  segment test, not a radius), or once you're clearly past it on the road after cutting a corner. Reset puts you back
  on the line rolling the right way; well lost, at the last checkpoint you made. Stuck against something, the game
  tells you Reset is there.
* **Camera** (`src/player.js`): the chase view looks a little ahead along where you're going, more with speed; the
  view widens a touch in a slipstream and kicks wide the moment nitro lights.
* **Slipstream**: a wider, more forgiving wake (4 to 24 m behind a car), still worth up to 30% less drag and a faster
  nitro fill; in it, SLIPSTREAM and a meter on the race bar, air streaming back off the car ahead, a cool tint at the
  screen's edge and a tick on the pad.
* **Speed lines and nitro** (`src/raceFx.js`, `www/hud.css`): speed lines are streaks of air in depth, born small near
  the vanishing point and stretching and thickening as they rush past, faded at the centre and the edges, more and
  longer with speed; nitro lights with a pop of flame from both pipes, a red-and-blue chromatic push round the edge of
  the screen and a flash of the nitro button. Best lap shows under the time on circuits.
* **Gates** (`src/raceProps.js`): the holographic flags are a teardrop now, not a tall panel, the beams of light are
  slim, the strip across the road is chevrons that fade out towards the flags, and the flash as you go through is a
  ring of light only (no disc over the road).
* **The streets to yourselves**: as before the traffic goes and the services are stood down; now cars parked on the
  racing line are put away too, and the sweep runs every second while you race, so nothing that streams in with the
  town gets onto the route. It all comes back when the race ends.

## New in v0.55 (car cabins)

* **A proper cabin in every car** (`src/carInterior.js`): from the Driver camera, every car you can drive (bar the
  Range Rovers, which have their own) has a cabin built to its own shape, sculpted rather than boxed: a moulded
  dashboard with a cowl over chrome-ringed dials, a lip and a recess, a chrome strip and the centre stack standing
  out; door panels with a sill rolling over to the glass, a padded insert, an armrest, the handle in its recess and a
  speaker; rounded, tapering pillars; a domed headlining with the overhead console, sun visors and grab handles;
  seats with bolsters round a stitched insert and headrests on chrome posts, the seatbelts on the pillars. The small
  things are there too: air vents with their slats, the climate dials and buttons, the hazard switch, the glovebox, a
  gear selector in its leather gaiter, cupholders and the armrest. The steering wheel has a stitched rim with thumb
  grips, a padded centre, three spokes with their buttons, the column and its stalks, and it turns with the front
  wheels with Cal's hands curled round it at ten to two and his arms bent back to his shoulders. The dials (speed,
  revs, gear, fuel, indicators, lights, handbrake) and the centre screen (the time, the radio, the next turn) are
  live, and the rear-view mirror and the wing mirrors show the road behind you (from a camera over the roof, a few
  times a second; a still sky-and-road picture on Low). The windscreen beads with rain for the wipers to sweep. It's
  lit with shadowing baked in when it's built (darker under the dash and down in the footwells, bright by the glass),
  the sun coming in through the windows, piano black, chrome and leather catching the light, the street lamps at
  night; one mesh in one material, so it costs a phone one draw call. Each car's trim has its own colours (black and
  silver, tan leather, light grey, black and red in the sports cars, cream). The imported cars are measured from
  their own bodies (where the windscreen meets the bonnet and the roof, the side windows' sill, the wing mirrors),
  the models' own insides are cleared when you're in the seat, and the driver sits where a driver sits in that car:
  low in a sports car, high and upright in a van or an SUV, nearer the middle in a narrow one.
* **Driving from the seat** (`src/player.js`, `src/vehicles.js`): the camera rides on the car's sprung body, so the
  cabin stays put around you while the car rolls into a bend and dives under braking (the view held a little level,
  as your eyes do). Your head moves with the forces (forward under braking, out of a bend, back into the seat when
  you accelerate), and you look into a bend before the car turns. The view from the seat is a little narrower than
  the chase camera's, so the cabin doesn't stretch at the edges of a wide phone screen, and the HUD speedometer gives
  way to the dials.

## New in v0.55

* **Parody brands** (`src/brandParody.js`): every real chain the map names — supermarkets, fast food, coffee, banks,
  bookmakers, petrol stations, high-street shops, hotels, gyms, car dealers' signs — now shows under the game's own
  parody (McDiddly's, Krunchy Fowl Co., Burger Peasant, Teskers, Spendsbury's, Costalot, Sparebucks, Dreggs, Big Pump,
  Barclaws…), in one table that signs, the minimap and atlas, titles, the phone and the HUD all read. Each parody chain
  has its own colours and lettering, not the real chain's. Local independents keep their names. The full table and the
  judgement calls: `docs/BRAND-PARODY.md`.
* **Signs** (`src/signs.js`, `src/tiles.js`): painted timber boards with mouldings, cut-out raised letters, deep
  lightboxes that glow at night, neon on dark backboards for takeaways, gilt lettering on cafe windows, and projecting
  signs on iron brackets; serif, sans, slab, script, condensed, rounded and black lettering with outlines, shadows,
  extrusion and letter-spacing; taglines (FREE HOUSE, Free delivery, Open 7 days); each shop always the same.
  Still one sign mesh per tile and one shared atlas: no new draw calls.

## New in v0.54

* **Better roofs** (`src/tileWorker.js`, `src/materials.js`): roofs now oversail the walls (about 30 cm at the eaves on
  houses, a verge on gable ends that aren't against a neighbour) with soffits under them. The coverings are drawn tile by
  tile: blue-grey natural slate, small plain clay tiles or big concrete interlocking tiles in brown, red or grey, with
  the shadow under each course, moss and lichen. (The old photo textures were timber shingle and Spanish barrel tile.)
  Some long house roofs get a dormer on the back slope.
* **Houses**: a soldier course or stone head over the windows on brick houses, and a shadow under each sill.
* **Shops**: dark pilasters and console brackets at each end of the fascia with a cornice over it; striped or plain
  canvas awnings on some independent shops and cafes.
* **Pubs**: painted timber fronts in the pub's colours, small-paned windows with etched lower glass, a hanging sign on
  an iron bracket (or a sign post on the forecourt of a single-storey pub) that glows at night, and hanging baskets.
  Inside: a panelled bar front, a brass foot rail, drip trays, and a back bar with a worktop, glass shelves, a row of
  optics and a lit cornice.
* No new draw calls: everything is in each tile's building batch, and the near detail stays off the far LOD.

## New in v0.53

* **Car lights at night**: the flat white slab in front of every car is gone. Headlights now really light the world
  (the road, kerbs, walls, other cars and people): a dipped beam is a wide fan with its hot spot 10 to 25 m out and a
  cut-off just below level, kicked up on the nearside as UK lamps are; full beam lifts the cut-off and reaches far up
  the road. Your car and the nearest others light the scene (on Low, just yours).
* Every lamp glows: headlights bright head-on with a lens streak when a car is coming at you, tail lights dim red and
  bright when braking (with a red glow on the road behind), white reversing lamps, amber indicators and hazards
  blinking with the body's lamps, siren bars; a car far down the road still reads as a pair of lights. In the wet,
  each lamp makes its own streak on the road.

## New in v0.52

* **Races look the part**: checkpoints are virtual flags, tall holographic feather flags either side of the road
  with chevrons running up them, a light strip across the road and a beacon rising from each pole (the next one
  grows with distance so you can pick it out), a ring of light and a flash as you go through. The start and finish
  are chequered flags with a waving START / FINISH banner and a chequered strip on the tarmac.
* **On screen**: an event card before the lights, glossy start lights and a big animated 3, 2, 1, GO!, a green flag
  waved at the off and the chequered flag at the finish, a slanted race bar (place, lap, time, checkpoints with a
  progress bar), checkpoint splits and FINAL LAP, a results card. On the minimap and the Road Atlas the route glows
  and the checkpoints are numbered badges, the finish a chequered flag, the other cars dots in their own paint.
* **Controller**: with a pad in use the touch controls step aside (the top row stays); touch the screen and they're
  back.
* **Sound**: real engines under load for the sports cars (a flat-four on a dyno for the TT RS, the hot hatches, the
  M3 and the 911, a Maserati and an Audi V8 for the Maserati, the Jaguar, the AMG and the sports cars), with pops
  and crackle when you lift off and backfires from the V8s; cars passing you whoosh by (real pass-bys, timed to
  when they're level); electric cars whine; everything outdoors has a street's reverb (a real impulse response);
  a compressor and limiter on the mix. All new recordings are CC0 (www/sfx/CREDITS.txt).

## New in v0.51

* **A better developer menu**: tabs instead of one long list, a search box ("porsche", "rod", "rain", "Bracknell"…),
  and your recently used buttons at the top.
* **Every vehicle**: all 41, the racing cars included (Porsche 911, Audi TT RS, Maserati GranTurismo, Jaguar XKR GT2,
  Mercedes-AMG G63, BMW M3…), by name and grouped. Tap one and you're in it, or park it beside you; pick the paint.
  New vehicles turn up in the list on their own.
* **Items**: give yourself the float, carp or lure rod, the landing net, mat, tackle and bait, the drone and its
  upgrades (or everything at once), then go straight to a lake or fly the drone. Cash too.
* **Weapons**: any of Cal's weapons, or fists, from the menu.

## New in v0.50

* **Race now, from the phone** (`src/racing.js`): every race in the **Races** app has **Race now**: you're put straight on its grid (in the car you're in, or on foot in the car you pick: Porsche 911, Audi TT RS, Maserati, Jaguar GT2, G63 or M3), the streets round it streamed in, and the start lights begin. **Route to start** is still there if you'd rather drive to it.
* **Your own races** (`src/raceTrack.js`): **Create a race on the map** opens the Road Atlas: tap the start and then the way you want to go; the route follows the real roads between your points (drawn as you go, with its length and roads), **Circuit** brings it back round to the start for 1 to 9 laps, **Undo** takes the last point off. **Save** keeps it in the Races app (with your best time, like the others); **Save & race** puts you on its grid. They're built the same way as the six street races: the racing line down the nearside half of the road, checkpoints every 250 m, five rivals on an eight-car grid, the AI racing drivers.
* **The streets to yourselves**: while a race is on, the traffic goes, the police, ambulances, fire engines, buses and cabs are stood down out of sight, any 999 call ends, the people on the pavements (and officers on foot) go, and nothing new turns up; when it's over (finished or quit) everyone's back. Parked cars stay where they are.
* **Sharper handling** (`src/carPhysics.js`, `src/input.js`, `src/player.js`): the steering wheel turns half as fast again at speed, the cars hold a little more grip and turn in rather than pushing on (less built-in understeer, a stability control that lets them rotate), the brakes bite harder (100 km/h to a stop in about 27 m, it was 31), the accelerator comes in faster, the steering buttons ease in in a seventh of a second (was a quarter), and the chase cameras swing round behind the car in about a fifth of a second instead of half a second, so it turns when you steer. Measured: 20% more turn in the first half second of full lock, 10-15% more cornering grip. The racing drivers use the same steering map.
* **Forza-style racing** (`src/raceFx.js`): a **driving line** on the road ahead, chevrons along the racing line, green where you can stay flat, amber where you'll need to lift and red where you must brake for what's coming (from your speed and the corner speeds along the line), fading out 150 m ahead; **checkpoint gates** of light, two tall pillars and a beam with chevrons rising through the curtain between them (the next bright, the one after dim, the finish gold); **nitro**: blue flames out of both exhausts of every car using it with a blue glow on the road behind, and on your screen speed lines streaming in from the edges, a blue edge and the view kicked wide; at very high speed the speed lines come anyway, thinner; **start lights**: three reds, then green; your place flashes green or red as you gain or lose one.
* **Race sounds** (`src/audio.js`, all real recordings): nitro goes in with the deep end of a real whoosh and a low thump, the engine is pushed harder and higher while it burns, and the rush of air past the car rises with your speed and swells on nitro (the wind recording); checkpoints bleep, the finish bleeps twice, and a win gets fireworks (the festival recordings, high and far off).

## New in v0.49

* **Street racing** (`src/racing.js`, `www/world/races.json` from `tools/racing/build_races.mjs`): six races on the real roads, each with a start gantry (a chequered banner and a beam of light you can see from a long way off), a flag on the minimap and the map, and a listing in the phone's **Races** app with a route to its start. **Woodley Streets** and **Bracknell Roundabouts** (2 laps), the **Reading IDR Night Run** (2 laps), the **M4 Sprint** from junction 10 to 8/9 (11 km), **Hurst to Twyford Lanes** and the **Wokingham to Bracknell Dash**. Stop under a gantry in any car and **Start race** (the button, G, or D-pad down). Five rivals line up in cars like yours (the new sports cars when you bring something quick); the lights count down on real beeps; checkpoints every 250 m are glowing gates with the sat nav routed to the next and the race line drawn ahead on the minimap; your place, lap, time and checkpoint are on screen, with a warning if you're going the wrong way and **Reset car** (the button, G or D-pad down) to put you back on the road. The rivals are driven through the same car physics as you by an AI racing driver: it takes a line through each corner at the speed the tyres allow, brakes for the corners ahead, goes round slower cars and the traffic, gets itself out of trouble, and catches up a little when it's well behind (and lifts when it's well ahead). The top three take prize money (£1,500 to £4,000 for a win); your best time and wins at each race are kept.
* **Nitro and slipstream**: in a race, a nitro meter fills slowly, and faster tucked in behind another car; **Nitro** (the button, Circle on a controller, B on a keyboard) burns it for half as much power again. Behind another car at speed, its slipstream cuts your drag by up to 30% (the rivals use both). The camera widens and the road rumbles at very high speed and on nitro.
* **Five new cars** (`www/vehicles/sportcars.*`, from the project owner's models by `tools/vehicles/sportcars_blender.py` in Blender 5.1 and `bake-sport-cars.py`): a classic **Porsche 911**, an **Audi TT RS**, a **Maserati GranTurismo**, the **Jaguar XKR GT2** racer and a **Mercedes-AMG G63**. Each drives its own way (the rear-engined 911, the four-wheel-drive TT RS, the GT2 on slicks with little help, the heavy, tall G63), they turn up now and then in the traffic, and they're on the grid at the races.

## New in v0.47 and v0.48

* **Cars catch fire and blow up, and fire is rebuilt** (`src/vehicleFire.js`, `src/fireFx.js`): shoot a car's bonnet and it smokes, catches and goes up; motorbikes too. See *Cars on fire, and blowing up* and *Realistic fire* under What runs.

* **People about town** (`src/peds.js`, `src/stations.js`): people walk anywhere across the pavement (2 m, 2.6 m beside A and B roads) or the full width of a footway or pedestrian street, drifting as they go; someone quicker goes round, and two meeting each keep to a side. Each sets off somewhere of their own by the hour (a shop, work, home, a park, a bus stop, the station, or just a walk) by their own route, and work and home mean in at a door rather than standing in the street. In parks they wander the grass, sit on benches and jog. At a bus stop they queue loosely along the kerb facing the road and walk to the bus's front door to board; passengers step off at the door. At the station they climb the ramp to wait on the platform; when a train stops, a few get off and walk down into the street, and those waiting walk to the doors and board.
* **Gunfire** (`src/peds.js`, `src/police.js`): a shot sends everyone in earshot running at their own pace, round buildings rather than into them, and they carry on from wherever they got to (often straight indoors) instead of sliding back to the spot they ran from. A killing's witnesses run too instead of standing pointing, and the one who calls it in does so once clear.
* **Drivers** (`src/traffic.js`): cautious, ordinary and assertive temperaments (speed, following gap, pull-away, whether an amber is a stop, patience at a right turn); a moment's reaction before moving off so a queue pulls away one car at a time; a little wander within the lane and a drifting speed.
* **Ambulances** (`src/emergency.js`, `src/police.js`): casualties in one place are one scene. One ambulance treats them nearest first; a second comes only when three or more are still waiting; never more than two at a scene.
* **Police pursuits** (`src/wanted.js`): the cars work as a team (TPAC): a lead car follows at a safe gap, others intercept ahead, PIT you, box you in front, behind and alongside when you slow, and make a rolling block. A stinger is laid ahead of you with a car at the kerb, and their driving avoids other traffic.
* **A calmer look** (`src/materials.js`, `src/post.js`, `src/tileWorker.js`): pavements, paths and squares follow the ground (no grass and tarmac blotches through the flags); grass meets paving along clean contours instead of ragged blobs and 2 m steps; car parks are tarmac with painted bays lined up with the cars in them; brick is less contrasty, trims and frames off-white, roofs and block paving calmer, distant windows read as glass; a gentler grade and less sharpening.
* **Cleaned out** code and files left from older versions: the v0.3–v0.5 prototype (`legacy/`), its save migration and the Android shell's migration page, the old procedural character rig, an old rail-line file and its tool, Leon's model, and functions and imports nothing used.

## What runs

* **World**: 3,730 streamed 256 m tiles (the whole study area and a 1 km corridor along the M4 from J12 to J8/9, 219 km²) in two LOD rings, built from OSM and EA LIDAR. Each building footprint becomes its own closed mesh with gabled or hipped roofs, chimneys, procedural façades, front doors, shopfronts and lit windows. Carriageways, kerbed pavements, paths and plazas are seamless polygons; markings include centre and lane lines, stop and give-way lines, zebras with zig-zags, and studs at signalised crossings. Bridges and flyovers have decks, parapets and piers on separate levels. Also streamed: street lamps, trees, walls, hedges, fences, shop fascias, rails, bus stops and shelters, canopies, the Cemetery Junction gateway and Reading Town Hall.
* **Roads** (`src/roadProfile.js`, `src/roadDetail.js`, applied when the network loads): every bridge deck spans between the embankment crests in the LIDAR ground and rises only for headroom over the road or railway beneath. Roads climb to a deck at their class's grade (motorways 3 %), on earth embankments with abutments. Holes in the ground under roads (culverts, underpasses) are filled. The M4's dropped River Loddon spans are rejoined, and one-way carriageways that leave the map no longer send traffic back the wrong way. Motorways have a hard shoulder and 3.65 m lanes, a concrete step barrier in the central reservation and red/amber/white studs. Dual carriageways get a steel safety fence, and so do the verges of high embankments. Markings follow TSRGD: hazard lines before junctions, single broken give-way lines at roundabouts, broken motorway edge lines where a slip road joins or leaves, and zig-zags only at stand-alone crossings. Signal stop lines and heads come only from traffic arriving at a signal. The drawn road always matches the height traffic drives at: decks carry on as approach slabs while a road leaving a bridge stands above the ground, the ground is cut down where it stands above a road (underpasses, the gaps between bridge spans, cuttings narrower than the 4 m terrain grid), and a deck carries any piece of road the ground under it falls away from (a slip road climbing beside a cutting); the player drives on those decks too. Bridge piers stand clear of the roads, rivers and railways beneath. Bus stops mapped in the carriageway stand at the kerb on the side their buses use, with a BUS STOP box where buses pass; every flag and shelter is fitted onto the drawn footway, clear of the road and of buildings (`npm run stops` → `www/world/stops.json`).
* **Trains and stations** (`src/trains.js`, `src/stations.js`, `tools/rail/build_rail.mjs` → `www/world/rail.json`): the Reading–Waterloo line (Reading, Earley, Winnersh Triangle, Winnersh, Wokingham, Bracknell, Martins Heron) and the Reading–Basingstoke line (Reading, Reading West) run trains every few minutes on the left-hand track each way, stopping at every station and reversing at the ends of the map. The Great Western main line east of Reading has four tracks, paired by use: stopping trains run on the relief (slow) lines on the north side between Reading and Twyford, calling at both, and fast trains run non-stop on the main lines on the south side through Reading and Twyford to the edges of the map; on every line the up (towards London) and down services each keep to their own left-hand track, and no two lines share a track. Every station has a lit platform beside each running track (one at a terminus) with tactile paving, a yellow line, shelter, benches, lamps and name boards, level with the train's floor; where a station stands in a cutting the ground is cut back down to the track under its platforms. Walk onto a platform and press Triangle (or Board) when a train stands there to get on; the doors open on the platform side, the cabin shows the next station, Triangle requests the stop, and at the end of the line everyone gets off. Waiting passengers board and alight too.
* **Procedural detail and street life**: houses get canted bay windows (some two-storey), door hoods on brackets, fascias, soffits, gutters and downpipes, bargeboards, ridge tiles, chimney pots and a plinth. Streets get wheelie bins, telegraph poles with line wires and drops to the houses, pillar boxes, litter bins and benches. All of it is built inside the existing tile meshes, so it adds no draw calls.
* **Image and frame rate**: the scene renders at a dynamic internal resolution and is upscaled with FSR 1 (edge-adaptive upsampling + sharpening), so the image stays sharp while the scale moves to hold 60 fps (30 fps evenly paced as the floor). The cloud sky is baked into a cube map four times a second instead of raymarched per pixel; cars beyond 70 m use a light LOD.
* **A steady picture** (v0.21): nothing should shimmer or flicker as you move.
  - **Shadows**: the sun's shadow map follows you in whole shadow-map texels, measured in the light's own frame (`main.js placeSun`). It used to slide under the world by fractions of a texel every frame, so every shadow edge crawled as you walked or drove. It now also turns with the sun in quarter-degree steps rather than a little every frame. The normal offset is two shadow texels instead of 0.6 m, so shadows meet the feet and wheels that cast them, and bins, bollards and animals cast shadows again.
  - **Windows and shopfronts**: frames, glazing bars, sills, doors, shop mullions, fascias and cladding ribs are drawn per pixel. They are now anti-aliased against the pixel's footprint on the wall, and the rooms seen through distant windows settle to their average colour. Before, detail thinner than a pixel snapped on and off as the camera moved.
  - **Ambient occlusion**: GTAO's noise pattern is smoothed by two depth-aware blur passes, so contact shadows no longer crawl.
  - **Reflections**: screen-space reflections are kept to surfaces facing up (wet roads, puddles, bonnets). They shimmered on upright glass.
  - **Trees**: trees fade out over the last 70 m before the tree draw distance, instead of whole tiles of them popping on the skyline.
  - **Resolution**: dynamic resolution only sharpens again after two quiet checks in a row, in small steps.
* **Weapons** (v0.32, `src/weaponsData.js`, `src/combat.js`, `src/armIK.js`, `src/fx.js`; models `www/weapons/`, recordings `www/sfx/guns/`, credits in `www/weapons/SOURCES.txt`): Cal carries all ten, with unlimited ammunition (magazines still need reloading): a combat knife, a pistol, a heavy pistol, an Uzi, a suppressed SMG, a pump shotgun, a sawn-off, an assault rifle, a carbine and a sniper rifle. They come from the owner's Silo game (the Quaternius Ultimate Guns Pack, CC0) with the owner's real firing and handling recordings: 9 mm, .308 and 20-gauge reports, and the right magazine, bolt, slide and shell sounds through each reload.
  - **Choosing**: the weapon button (or X, or LB on a pad) opens the weapon wheel; 1-0 and - pick one directly; Fists puts it away. The Hit button becomes Fire (Slash with the knife); R or the pad's left stick button reloads. The ammo count shows by the buttons.
  - **Free aim** (v0.38, the default; Settings → Aiming): hold **Aim** (the button left of Fire, K or the right mouse button, L2 on a pad) and the gun comes up, the camera comes in over your right shoulder and the view slows for fine aiming; on touch, a quick tap on Aim keeps it up until you tap again, so your thumb is free to drag the view and fire, and a thumb slid on Fire or Aim aims as well. Nothing locks on and nothing snaps: the crosshair stays in the middle of the screen, turns red while it's over a person, and the round goes down the crosshair's line, so what's under it is what's hit. (It used to fly from the muzzle, a hand's width off that line, so a shot aimed just past someone could clip them.) The tracer still leaves the muzzle, and anything in the first couple of metres in front of the gun stops the round, so you can't shoot through a wall you're pressed against. On a pad, the right stick aims on a curve (a small push is a small, slow movement) and speeds up when held hard over. `tools/test/playability.mjs aim` checks it in the game.
  - **The crosshair is true** (v0.35): the round lands where the crosshair is (within the gun's spread). Measured on every gun against a wall 17 m off (800x400 view): the pistols, rifles and sniper within 0.6-3 pixels of its centre, the SMGs within 6 (their spread), shotgun pellets 7-14 around it.
  - **Lock-on** (v0.33, Settings → Aiming → Lock-on (auto aim); `src/combat.js` targeting, as in GTA's assisted aim): with a gun out, hold **Aim** (the button left of Fire; K on a keyboard or the right mouse button; the left trigger on a pad) and you lock on to the best person in front of you (nearest the middle of the view, then the nearest, police and the wounded first) if there's a clear line to them. Red brackets close in on them, the gun comes up, the camera goes over your right shoulder and swings round to keep them in view, and every shot goes at them. Swipe sideways (or **Next**, T, the right stick's click) to move the lock to the next person that side; swipe up to aim at the head (a round to the head kills), down for the body. When they drop, the lock moves on to the next after a moment. The sniper rifle's scope zooms right in. Without Aim, firing pulls on to whoever is close to the line of the camera and marks them in red.
  - **Aiming on the move** (v0.33): moving one way and aiming another, the upper body turns from the hips towards the aim (up to about 70°) while the legs keep going; past that the whole body turns. Before, the walk and the aim pulled the body between them and the arms crossed over. The trigger finger lies along the frame until the gun comes up, each shot rocks the shoulders back, and a long gun is carried at low ready when running.
  - **Holding** (`src/armIK.js`): each weapon is held by type, worked out on Cal's own skeleton every frame on top of their walk and run: a handgun in two hands, an SMG in front of the chest, a long gun with its butt in the shoulder and the other hand on the handguard or pump, the knife low and ready. The fingers wrap the grip and the trigger finger sits on the trigger. It's lowered while you walk or run and comes up to aim when you fire, turning the body towards the target. Reloads are animated (the magazine hand goes to the gun, a shotgun is fed shell by shell, the pump is racked, the bolt is worked).
  - **Where a round hits** (v0.33, `src/peds.js` shotWound, `src/hitReactions.js`): the head, the body, an arm or the legs, and from in front or behind. Hit in the body from the front, they jolt back and double over the wound; from behind, the chest is thrown forward and they stumble on; in the leg, that knee goes and they drop onto it; in an arm, they're spun round by it. Then some run off clutching the wound (a leg wound makes it a limp), and some go down and lie there hurt, writhing, before getting up and limping away. A head shot drops them where they stand; others stumble a step or two before collapsing, and a pool of blood spreads out under the body. Next to the gunfire some people freeze with their hands up before they run.
  - **The street** (v0.33, `src/breakables.js` shoot): a lamp post's lantern shatters and goes dark; bins are knocked flying; fence panels and benches splinter and give way; hedges, shrubs and trees throw leaves; walls chip. Cars: a tyre goes flat and that corner sits down on its rim, a parked car's alarm sounds with its hazard lights flashing, and a car shot up enough smokes from under the bonnet.
  - **Shooting**: the round goes where the crosshair is (with Lock-on, at the person locked on). Rounds are traced against people, vehicles, buildings, the ground and inside walls. Each shot has a muzzle flash with its light, smoke, a tracer and an ejected case; the shotguns fire a spread of pellets. Bullets leave holes in walls, floors and the road with chips and dust; on a car they spark, dent its panels (the damage shows) and break glass at window height; people flinch, stagger and, if it's lethal, crumple to the ground and stay there. Gunfire sends everyone nearby running.
* **Fighting** (v0.32, `src/combat.js`, `src/hitReactions.js`): with fists, Hit throws a jab, cross, hook and front kick as a combo (keep tapping), each its own animation; the knife slashes. The person hit reacts to where the blow came from and how hard: the head snaps back from a jab, they double over a body shot, a hook staggers them, and a kick or a few too many knocks them down; they lie there, get up and run. Blows land with a hit-stop and a camera jolt and the recorded punch and kick sounds.
* **Robbing shops** (v0.32, `src/robbery.js`; layouts in `src/interiorPlan.js` `shop()`): 44 shops you can go into, 24 of them new: Co-ops, Tesco Expresses, Sainsbury's Locals, One Stops, Nisa Locals, Londis, Budgens, Premiers, Spars, Costcutters, independent corner shops and the petrol stations' shops, each laid out a little differently in its chain's colours (aisles, chillers, a freezer, a newsstand, a cash machine, the till counter with its cigarette gantry). They're listed under *Shops to rob* in the atlas's places. There's a shopkeeper behind the till; walk up to it and press **Rob the till**. With a gun out their hands go up and the till's emptied in a couple of seconds; with the knife a little longer; bare-fisted it takes a lot of shouting and nearly half of them refuse. The alarm goes the moment you start and someone rings 999: the police come on blue lights with backup. The till gives £90-£450 (more at a petrol station), much less from a shop that was done in the last ten minutes. Then get away.
* **Shops, takeaways, pubs and TechZones, inside and out** (v0.44, `src/interiors.js` `showcase()`, `src/materials.js`, `tools/blender/`): walk up to a shop, takeaway, pub or TechZone you can go into and its windows show its real room, which is what you then walk into: the stocked shelves, the till and the shopkeeper, two to four shoppers browsing their aisles and someone at the till; the diners, the staff behind the counter and the menu boards; the drinkers and the bar; TechZone's drones, tables and staff (the nearest two within 30 m, on foot; the glass is cut away only where the view through it lands in the room, so you never see out through the back of the building). Inside, the front wall is the shopfront the street sees, its glass, glazing bars, transom and door at the same heights, and walls that are blank outside are blank inside. Further off, and in every other café, takeaway and pub on the map, the window shows a room rendered in Blender (`eateries.py`): a café's counter, cake cabinet, coffee machine and chalkboard with tables in front; a takeaway's counter, kitchen, staff and backlit menus; a pub's bar with its pumps, optics and back bar of bottles. Shops show their shelving, stocked from 66 modelled products (`shelves.py`). Independent cafés, chippies, kebab and Chinese takeaways, pizzerias and restaurants are recognised by name. A petrol station's shop or a drive-through the map doesn't tag as a shop always gets its shopfront on the wall its door is in (tiles loading together could swap their lists of enterable buildings, so it sometimes went blank). **Uniformed crews on WebGPU**: the crowd's material for people in uniform and at work used 13 vertex buffers and 18 inter-stage variables, over WebGPU's limits of 8 and 16, so on a WebGPU device police officers, firefighters, paramedics and shop, café and pub staff didn't draw at all (a stretcher wheeled itself out of the ambulance); the per-person data is now one interleaved buffer and the varyings are packed into 15 (`src/humans.js`). The animals had the same trouble with shadows on (9 vertex buffers: no foxes, deer, birds or walkers' dogs on WebGPU, just a lead in the air) and the same cure (`src/wildlifeModels.js`).
* **Front doors** (v0.46, `src/doorModel.js`): every building you can go into has a proper front door, the same one outside and in (it was a plain pale-blue glass slab). Houses: a composite door in a white uPVC frame, raised panels and frosted glazing in one of four styles, some with a fanlight over the door, a chrome letterbox, a lever handle, some a knocker. Shops, takeaways, offices and TechZones: an aluminium-framed glass door you can see into (a pair when the doorway's wide), pull handles, kick plates, PUSH and PULL and the opening hours on the glass. Pubs: a gloss-painted door with etched glass in its top panels and brass push and kick plates. Churches: oak boards with iron straps; warehouses: a steel door with a push bar. Each stands at its floor's height, with a step up to it from the pavement.
* **Cars on fire, and blowing up** (v0.47, `src/vehicleFire.js`, `src/fireFx.js`): put rounds into a car's bonnet (about seven from a pistol; a motorbike's engine and tank about four; a bus or a fire engine takes a lot more) and the engine starts to smoke, white-grey at first, then darker, and then it catches. The fire starts in the engine bay, licking out round the bonnet and through the grille, and spreads back through the cabin (the windows glow orange from inside) to the boot until the whole car's alight under a column of black smoke. Anyone in it gets out and runs, and people keep clear (those further off stop and get their phones out). Some seconds later the tank goes: a white flash that lights up the street, a fireball rolling up into black smoke, a ring of dust blown out across the road, glass, panels, lumps of engine and burning bits flung out in arcs, a deep bang (a real recording) that reaches you after the flash if you're far off, the camera shaking and the controller rumbling. The car is thrown into the air turning over, bounces, and comes down a blackened shell on its rims (soot black, blistered rust, the glass gone, the lamps dead), still burning, then burning down and smouldering out over a couple of minutes, a scorch mark on the road under it. Anyone within about 4 m is killed and thrown; further out they're knocked flat (and the ambulance comes); you're hurt or knocked off your feet, and killed if you're still inside. The cars round it are shoved, dented and have their windows blown in, and one parked close enough catches and goes up in turn. Shooting a car that's already burning sets it off sooner; rounds into the back can hole the tank and set it alight from the rear. Cars smashed up badly in crashes catch fire the same way (yours only once its engine's completely gone, with a warning and time to get out). If the fire brigade get the hose on it before it goes, it doesn't go, and they put out what's left of one that has. Bins, benches and fence panels nearby are thrown, lamp lanterns blown out. Kills from it count against you with the police. Three rounds through a petrol pump set the forecourt off with a fireball too.
* **Realistic fire** (v0.47, `src/fireFx.js`): every fire is now a crowd of particles (one draw call for the flames, one for the smoke) instead of a few sprites: tongues of flame born white-yellow and small at the root, rising and stretching, reddening and thinning to a ragged tip, over a glow that fills out the body of the fire; embers rising and drifting; smoke that leaves the top of the flames, rolls upwards, spreads and drifts down the wind (more the higher it gets), black off a burning car, grey off a doused one, lit orange from below by the fire, drawn back to front. Fires light the world around them: the four strongest near you flicker orange on the road, walls, cars and people (much more at night), and an explosion's flash lights up the whole street for a moment; they show in the wet road too. House, shop and pub fires and the forecourt use it as well.
* **Fires** (v0.46, `src/emergency.js`): now and then a house, a shop, a takeaway or a pub you can go into catches fire (70-320 m from you, never Cal's home or the trap house): flames out of the ground-floor windows and upstairs, the rooms alight behind the glass, black smoke rolling off the roof, and a 999 call. The fire engine comes on blue lights; the crew run the hose out to the front and put it out window by window (the last to catch goes out first), soak it, make up and leave, and soot stains the wall over every window that burned. Put three rounds through a petrol pump and the forecourt goes up: everyone runs, and the brigade come for that too.
* **Pubs** (v0.29, `src/pubGames.js`; layouts in `src/interiorPlan.js` `pub()`): eleven real pubs from the map: the Bull and Chequers on Woodley Green, the Royal Oak (Paley Street), the Walter Arms (Sindlesham), the Cunning Fox (East Reading), the Swan Inn (Three Mile Cross), the White Horse (Emmer Green), the Palmer Tavern (Cemetery Junction), the Elephant and Castle (Hurst), the Shinfield Arms, the Bull Inn (Arborfield) and the Bull at Barkham. They're listed under *Pubs* in the atlas's places.
  - Inside: a bar along the back with hand pumps, a back bar of bottles, stools and bar staff; drinkers at the tables and the bar, busiest in the evening; dark beams, a dado rail, pictures and a fireplace. Each has a pool table under its own light, a dartboard in its cabinet with the oche marked out, and a fruit machine.
  - **Buy a drink** at the bar: lager, bitter, cider, stout, wine, spirits, shandy and soft drinks, with crisps, scratchings and chips. A few pints go to your head: the camera sways and your walk wanders, wearing off over a few minutes.
  - **Darts** against one of the regulars, for fun, £5 or £20 (the winner takes both stakes). Three rounds of three darts, highest total wins, scored like a real board. Hold where you want to aim, which sways (more after a few pints), and let go to throw. (v0.32) The board is a sisal board in its cabinet with the wire spider and number ring; each dart (barrel, shaft and flights in the thrower's colour) flies in from the oche, thuds into the board and quivers there, its score pops up off the board (a 180 gets the call), and the chalkboard keeps the totals and the last three darts.
  - **Pool**, UK eight-ball, reds against yellows. Drag back from the white to aim (the line shows where the object ball goes and where the white goes off it) and set the power on the meter, then let go: the cue comes through and strikes. (v0.32) A proper table: baize with its nap under the lamp, cushions, a mahogany frame with its diamonds, leather-trimmed pockets; shaded balls that roll (the spots on the white and the 8 on the black turn with them), drop into the pockets and line up in the ball return; a tapered cue with tip, ferrule, maple shaft and butt; the clicks of the balls and the cue are real recordings. You must hit your own colour first, potting the white is a foul, and the black wins it once your colour's cleared (too early loses). The regular plays a sensible game with a pub player's aim.
  - **Fruit machine**: £1 a spin, three reels. Three of a kind pays up to £100, two cherries £2 and a pair £1, and after a losing spin you sometimes get holds. Like a real one it pays back less than it takes.
  - The world pauses while a game is on the screen.
* **Takeaways** (v0.27, `src/restaurants.js`, `src/food.js`; layouts in `src/interiorPlan.js` `food()`): 23 real fast-food places from the map's names and shop signs (OSM): McDonald's (4), Burger King (2), KFC (3), Popeyes, Wendy's, Nando's, Greggs (2), Subway (2), two kebab shops, two fish and chip shops, Domino's (2) and Tortilla, spread over 19 places, with no two of a chain close together. Each is drawn as a unit fitted inside its real building, with an orange icon on the maps, and listed under *Takeaways* in the atlas's places.
  - Inside: a counter right across the room with a till per serving point and someone behind each, cooks in the kitchen along the back wall (fryers, grills and warmers for burgers and chicken, a doner spit, a fish range, a pizza oven, bread ovens, coffee), lit menu boards with the dishes and prices, booths, tables, a window bar with stools, a drinks and sauce station, bins, and order kiosks in the burger places. People are eating at the tables, more at lunch and teatime.
  - Ordering: walk up to a till and press **Order**. The server turns to you and the menu opens (burgers, fried chicken, peri-peri, subs, bakes, fish and chips, kebabs, pizza or burritos, at typical high-street prices). Pick what you want, then **Eat in** or **Takeaway** and pay. Your number's called a few seconds later. Eat in and you sit down and eat while a quarter of an hour goes by. Takeaway and you carry the bag: tap **Takeaway · Eat** on the screen to eat it wherever you are, even driving. Walk out before it's ready and it's bagged up for you.
  - The menus use plain dish names, not the chains' own product names. The places' names are the factual names from the map in plain type (no logos), and their colours are neutral, not the chains'.
* **Fuel and petrol stations** (v0.27, `src/fuel.js`): every car has a tank (a Range Rover 90 litres, a hatchback 45, motorcycles 9-15). A full tank lasts about 60 km, so you do stop for fuel. There's a gauge beside the speedometer, a warning when it's low, and when it's dry the engine cuts out; you can then ring a mate to bring a can (£20). Sixteen petrol stations, found from the forecourt canopies beside the map's fuel-station shops: Sainsbury's, BP (including both sides of the M4 services), Shell, Esso, Asda and Morrisons. Each gets pump islands under its canopy, plus a canopy where the world didn't already draw one, a blue pump icon on the maps, and a *Petrol stations* list in the atlas. Pull up beside a pump, stop and press **Fill up**: it fills at £1.45 a litre until it's full or you stop it, and their shops are kiosks you can walk into.
* **Bikes** (ChatGPT's motorcycles branch, `src/motorcycles.js`): scramblers (dirt bikes, which keep their grip on grass and tracks) and road bikes, with field-recorded engines, ridden by people in the traffic and parked now and then at the kerb. Cal's orange scrambler is parked across from his Range Rover at the start. Get on with **Get in** and ride them like a car; they use fuel too, with 9 and 15 litre tanks.
* **Cash**: Cal starts with £1,500 (there are no wages yet; Dev → *Add £500*), spent on food and fuel and saved with the game.
* **Wildlife setting** (v0.27): Settings → Wildlife. **Plenty**, the default, brings out about 3.5 times the foxes (in the streets as well as the gardens), 2.5-3 times the other mammals and 1.8 times the birds. **Realistic** keeps Berkshire's real numbers, which make a fox at night a rare sight.
* **Buildings you can go into** (v0.26, `src/interiors.js`, `src/interiorPlan.js`, `src/interiorMesh.js`; picked from the real buildings by `tools/interiors/scan.mjs` and `pick.mjs` into `www/world/interiors.json`): 52 of them across about 40 places, each marked on the Road Atlas (an icon per kind, named close in) and the minimap, and listed under *Buildings you can go into* in the atlas's places so you can route to any of them. Outside each there's a front door on the wall and a glowing ring on the path; stand on it and press **Enter**. Inside, **Leave** by the front door.
  - **The trap house**, Drovers Way, Woodley: a two-storey ex-council semi. Downstairs are the hall and stairs, a living room with the front window boarded up, a sofa, a big TV and a CCTV monitor, and a kitchen with scales and bags on the table and bin bags in the corner. Upstairs are the landing, a bathroom, the front bedroom with just a mattress on the floor, and the back bedroom, which is a grow room. The upstairs windows are foiled over. Nobody's home.
  - **The nicer house**, Sonning Meadows, Woodley: a big detached house with a central hall, oak floors, an open-plan kitchen and family room with an island, four bedrooms and a family bathroom.
  - **Homes everywhere else**: terraces, semis, detached houses, cottages in the villages, and single-storey bungalows with a corridor down the middle. Each one is laid out to fit its real footprint and furnished from its own seed (paint, wallpaper, carpets or wood floors, kitchen units, sofas, beds, pictures), so no two are alike.
  - **Warehouses**: racking aisles stacked with pallets and boxes, a forklift, an office cabin, roller doors and floor markings. **Offices**: a reception, desk pods with screens, a meeting table, a kitchenette, and a stair core up to a second floor. **Shops**: aisles, chillers and a counter with a till. **Pubs**: a bar with pumps and a back bar, tables, a fireplace and a dartboard. **Churches**: pews, an altar and stained glass.
  - **The Oracle**, Reading: a long concourse of glass shopfronts with lit signs, planters with trees, benches, a kiosk, an escalator and the upper gallery above.
  - **Looks** (v0.29): the light is baked into every surface. Corners and the foot of each wall are shaded, there's a soft shadow under every piece of furniture, daylight falls on the floor below each window, and a pool of light sits under each room's light. Homes get coving, a dado rail in the nicer houses, ceiling roses, panelled doors with lever handles, and chairs and tables with proper backs and rails. The takeaways get framed pictures, a feature band in their colour, and plants by the door.
  - **How it's built**: each interior is the biggest rectangle that fits inside the real footprint, front wall to the street, inside the building as the world already draws it. Its faces point inwards, so it can't be seen from outside, and you see the street through its windows. It is unlit, with the light baked in (ceiling lights, darker corners and low walls), so it adds no lights or shadows to the frame and never flickers. The stairs are ramps under the steps; walls and furniture stop you; the camera stays inside the room and under the ceiling. Trees and shrubs whose leaves would reach into the building are hidden while you're inside. Interiors are built during the fade as you go in (a house is 5,000-8,000 triangles, The Oracle about 17,000) and the last two are kept.
* **Road Atlas and minimap** (v0.23, `src/mapView.js`): both are drawn from the world's own data, at the screen's full resolution.
  - **Road Atlas**: printed road-atlas colours: motorways blue, primary routes green, A roads red, B roads orange, minor roads yellow and streets white, each with a darker edge, under number shields styled as UK road signs (blue for motorways, green with yellow numbers for primary routes, white for the rest). From the town view in, each 256 m tile's own drawing replaces the 4 m overview picture: land cover, water with its shoreline, pavements, squares, footpaths, the carriageways and every building footprint. Close in, buildings have outlines and a soft shadow and footpaths are dashed. Street names run along their streets (joined across junctions, reading left to right, never overlapping or cut by the screen's edge). Towns are in capitals, smaller places in italics. Railways are drawn black and white, stations as red rings with their names, and bus stops close in. Names keep clear of the controls and of your marker. You show as a blue arrow pointing your way, your cars as small car shapes, and police cars as dots that flash with the siren. A compass, a black-and-white scale bar and a key sit along the edges.
  - **Smooth to use**: the map is painted once with a margin all round and slid under your finger. While you pinch it is scaled, then painted sharp again once the zoom settles. It is repainted as more detail arrives.
  - **Minimap**: a mid-tone key (so it reads over any scene, day or night) with white streets, coloured main roads with dark edges, blue water, green parks, buildings raised with a shadow, black-and-white railways and dashed footpaths. It is drawn from a cached picture of the area round you, so it turns with the camera every frame (it used to step ten times a second) and is sharp on high-resolution screens. You show as a blue arrow with a white edge, and your brother is held at the rim when out of range.
* **Buildings measured from LIDAR**: every footprint's wall height, roof type (flat, gabled, hipped), roof height and ridge direction come from the Environment Agency LIDAR surface model (OGL), registered to the OSM footprints block by block (`tools/pipeline/lidar_buildings.py`, summary in `docs/COVERAGE.md`).
* **Driving and crashes** (`src/carPhysics.js`): each car is a rigid body on slip-angle tyres, with weight transfer, an engine power curve and automatic gearbox (5–7 gears), drag, engine braking and a rear-locking handbrake. Grip drops on wet roads, gravel and grass, and a tyre grips a little less per kilogram the harder it is loaded. Driving assists, as on the best mobile racers (Real Racing 3's steering assist and traction control, Gran Turismo's counter-steer assist) and on every modern road car (v0.22): the steering never takes more lock than the front tyres can use at that speed, turns more calmly at speed and centres quickly; ABS and brake-force distribution keep every wheel turning under braking; traction control gives each driven axle only what its tyres can put down while holding the corner; stability control pulls back a car turning faster than the steering asks; and the chassis understeers a little at the limit. (v0.32) The brakes bite at once: pressing the brake overrides a held accelerator, your own car gets a brake assist on top of the tyres and a touch more grip, so 70 km/h stops in about a second and a half and 15 m (it used to take a long time to start slowing). On **Easy** (the default) nothing spins however it's driven, dry or wet; **Realistic** lets the car move around more (less help on the sports cars). Before, braking or lifting off in a corner swapped ends in most cars, the rear-drive cars spun under power, and full lock at speed scrubbed at about half a g (`tools/test/unit/handling.test.mjs`). Collisions are impulses at the contact point against buildings, walls, big trees and other cars: glancing blows scrape and turn you, struck cars are shoved and spin, and hard hits shake the car (the police no longer come for a crash). Street things give way (`src/breakables.js`, thresholds in `src/breakSpec.js`): hit hard enough, lamp posts and telegraph poles snap and topple (lamps go dark), young trees fall, wheelie bins, litter bins, benches and fence panels are thrown, pillar boxes go over, hedges and shrubs are flattened and garden walls burst into bricks, each taking only part of your speed; nose into them slowly and they stop you. Buildings, mature trees, tall walls and guard rails always stop you. Crashes throw glass, paint chips, plastic and sparks, shed number plates and trim, jolt the body on its springs, leave smashed fronts steaming, and play the biggest hits in a moment of slow motion (`?slowmo=0` turns that off). Four damage zones per car crumple the bodywork, crack glass and break lamps; a smashed front loses power and pulls to one side (Dev panel → Repair). Also: skid marks, tyre smoke, an engine note that follows rpm, tyre squeal and scrapes, sprung bodies that dive and roll, a speed-widened camera and impact shake. `tools/test/unit/carphysics.test.mjs` checks 0–60 times, top speeds, braking distances (wet and dry), cornering, handbrake turns, crashes and tunnelling.
* **Cal's Range Rover** (`src/heroCars.js`, `www/vehicles/rangerover.glb`): his own car is a British racing green Range Rover, parked at the start beside his scrambler; Dev → Range Rover delivers another.
  - The model is the supplied one, with the wheels on their real axles: they roll with the distance driven and the fronts steer.
  - Handling: permanent four-wheel drive, a 330 kW V8 through eight gears and 2.45 t on air suspension; about 4.5 s to 60 mph and 150 mph flat out.
  - Lights are lit per pixel where the model's lenses are: headlights with DRLs, tail and brake lights, the high-level brake light, reversing lights and indicators.
  - The glass is glossy and tinted, and crashes crumple, scuff and break the lamps.
  - Sound: a real V8 (CC0 recordings) rebuilt into rpm-matched loops, with its own start-up and throttle blips.
* **People and cars**: one continuous, procedurally skinned body per person (eight canvas-baked faces with eyes, lashes, brows, stubble, beards, lips and age lines; strand-textured hair on hairline-following shells; clothing, hats, hoods, umbrellas, hi-vis), animated walking, running and posing on the GPU; detailed cars (hatch, hot hatch, saloon, estate, SUV, van, coupé, mid-engined sports car, police). Bodies are lofted shells with flat sides, a shoulder crease and a realistic cabin. Glass with pillars, swept headlights with projector bowls and LED strips, wraparound tail lights (brake, reversing, indicators), grilles, badges, shut lines and road grime are drawn per pixel. Cars also have UK plates, mirrors, cockpits, alloys and contact shadows, and AI cars indicate before turns.
* **Cameras**: the Cam button (or C) cycles Chase, Far chase, High, Driver and Cinematic while driving, and Close, Far and High on foot.
* **Water** (`build_world.py`, `materials.js: waterMaterial`): every mapped lake, pond, river, canal and open brook. Levels come from the LIDAR DTM (flat over open water); beds are carved below them, deeper away from the shore. The surface is lit by hand: wind-driven waves, rain rings, Fresnel sky and street-light reflections, sun glitter, clear shallows over the bed and dark peaty depths, lapping at the shore. Wade in and you slow down; past chest depth you swim (splashes, a spreading wake, no jumping); drive in and the water drags the car to a stop and floods the engine.
* **Wildlife, farm animals and pets** (`src/wildlifeSpecies.js` rules, `src/wildlifeSim.js` behaviour, `src/wildlifeModels.js` animated low-poly models drawn one instanced mesh per kind, `src/wildlife.js` glue; sources in `docs/SOURCES.md`). Forty-seven kinds recorded in Berkshire, each where and when it would really be. Who is about follows the land cover, water, trees, how busy the place is (pedestrian footfall) and the hour, set by the sun rather than the clock, so 21:30 at midsummer is still dusk.
  - **Rarity**: a fox in a shopping street at midday is vanishingly rare, but foxes are about the gardens at night. A hedgehog by day is rare but possible. Badgers keep further from people than foxes. Rain sends small birds and bats under cover.
  - **Lakes and rivers**: mallards, coots, moorhens, great crested grebes, tufted ducks, mute swans, and Canada, greylag and Egyptian geese. In early summer, ducklings, cygnets, goslings and coot chicks swim in a line behind their mothers. Ducks upend, grebes, coots and tufted ducks dive, geese go up the bank to graze, and they swim over if you stand still at the water's edge. Grey herons fish from the bank at dawn and dusk, and gulls work the water.
  - **Countryside**: herds of cattle (beef herds with calves), sheep (with lambs) and horses (rugged in winter) keep to their pasture. They graze as the herd drifts round the field, lie down to chew the cud at night and around midday, and cows come over to stare if you stand at the fence. Rabbits come out of their warrens at dawn and dusk and bolt back underground. Badgers leave their setts in the woods after dark. Also about: brown hares, pheasants, roe and muntjac deer, rooks cawing round their rookeries, buzzards, kestrels hovering over the verges and red kites circling everywhere.
  - **Gardens, parks and town**: cats doze, sit and roam, and some come over to wind round your legs. Grey squirrels dash up the trees. There are wood pigeons, blackbirds, robins, blue tits, house sparrows, starlings, magpies, crows, jackdaws, green woodpeckers and ring-necked parakeets, and feral pigeons round the crowds. In summer, swifts scream round the rooftops and swallows skim the fields and water. Nests sit in the trees, with a bird sitting tight and its mate flying to and fro with food in spring and early summer.
  - **After dark**: foxes (town foxes let you nearer), hedgehogs snuffling through the gardens (they roll into a ball if you come close), pipistrelle bats over the water and the trees, tawny owls, rats by the water and wood mice. Eyes catch the light.
  - **Dogs**: people walk dogs (labradors, retrievers, spaniels, collies, German shepherds, terriers, Staffies, French bulldogs, dachshunds and more), most in the morning and evening and in the parks. On the lead they trot at heel, stop to sniff and sit when their person stops. Off the lead in the park they range about and chase squirrels and pigeons.
  - **Reactions**: birds go up together when you, a dog or a car come too close, and settle again further off or in a tree. Deer stop and stare, then bolt.
  - **Nothing pops up in front of you**: animals passing through arrive out of sight, or far enough off not to notice, and birds fly in. Herds, flocks, warrens, setts and rookeries are in the same places on every visit.
  - **Calls**: the simulation knows when each animal calls (the dawn chorus, quacks and honks, the wood pigeon's coo, crows and rooks, the red kite's whistle, the tawny owl's hoot, barks, moos and bleats), and they will play once real recordings are in the sound bank; the game plays real recorded sound only.
  - `tools/test/unit/wildlife.test.mjs` checks the rules on a made-up map (`wildworld.mjs`): rarity, the hours, the places, nothing appearing in view, and dogs with their people.
* **Cal** (v0.47): Cal Ward is the one playable character (the game had two brothers to swap between until v0.47; Cal was kept for his fuller set of animations, his own standing idle and the better hold on a gun). He keeps his outfit, position, heading and vehicle across relaunches. A save from the two-brother game carries on as whichever brother was being played, now Cal, with both brothers' money and kit; Leon's white Range Rover and road bike stay as Cal's. You can walk, run, drive, park and get out (on the driver's side). Collisions apply against buildings, vehicles and people.
* **Traffic**: vehicles have stable IDs and persistent state, follow A*-routed journeys, keep to UK left-hand lanes, car-follow with IDM, obey signals, give way at junctions and roundabouts, don't block junction boxes, stop for zebras, and change lanes or overtake round stopped vehicles. Buses run the OSM bus routes and serve stops and queues. The bubble is simulated at full rate near you and more cheaply further out, without despawning anything in view.
* **People**: pedestrians walk pavements with destinations and time-of-day and district density. They walk in groups, chat, queue at bus stops, cross at signals (pressing the button) and zebras, react to horns, collisions, disturbances and rain (umbrellas, hurrying, sheltering), and get knocked down and back up (non-graphic).
* **Presets a phone can hold** (v0.35, `src/perf.js`): measured on the owner's phone, Medium was running at 30 fps with a shadow map, two scene lights and a sky reflection cube re-rendered every 3.5 s. Now:
  - **Low**: 720p, no post-processing, no shadow maps or scene lights, short distances (detail 220 m, stand-ins 480 m), 22 moving cars; runs up to the screen's refresh rate (120 fps on a 120 Hz phone).
  - **Medium**: 1080p at 60 fps. The scene renders at 50-85% of that (62% to start) and FSR 1 sharpens it up; bloom, no shadow maps (soft blob shadows under people and cars instead), no scene lights (every light in the scene is paid for by every lit pixel, on or off, so the headlights are the painted light pools on the road and the muzzle flash is its glow), no sky reflection cube, 36 moving cars and a third of the parked ones, 50 people. The starting street draws 0.43 million triangles in 119 draw calls (1.03 million in 166 on the phone before).
  - **High**: the screen's full resolution (up to 4K) at a steady 30 fps, with the shadow map, the headlight and muzzle-flash lights, GTAO, screen-space reflections, the sky reflection cube and grass.
  - **No stutter driving fast** (`src/tiles.js` drain): finished tiles used to be built into the scene the moment a worker handed them over, several in one frame when driving fast; now they wait and go in a few milliseconds' worth per frame, nearest first.
* **Graphics presets** (v0.33, `src/perf.js`, Settings → Graphics): **Low** 720p at 60 fps (no post-processing), **Medium** 1080p at 60 fps (FSR 1 upscaling from a dynamic internal resolution, bloom and shadows, no GTAO), **High** 1440p at 30 fps held steady (GTAO, screen-space reflections, grass, bigger shadows). The resolution is the screen's short side, never above the phone's own. There are fewer cars and people than before (moving traffic capped at 28 / 48 / 70 within 420 / 480 / 580 m of you, parked cars at 45 / 65 / 90% of the old fill, pedestrians at 40 / 70 / 110), which the frame rate needed: up to 110 moving cars were simulated over 650 m on Medium. Measured on Medium in a test browser on a street in Woodley, a frame went from 2.85 million triangles to 0.72 million. Most of that was the brothers' two Range Rovers: their cabins (seats, dash and trim, about 400,000 triangles each) were drawn every frame and into the shadow map wherever the cars were, even out of sight; now the cabin is drawn within 12 m or from inside, and the body casts its shadow only inside the sun's shadow box. Woodland canopy batches cast shadows only on High (in quarter-size cells there, so the shadow pass draws only the nearby ones); shrubs thin out past 60% of the tree distance on Medium; roaming wildlife is capped at 30 / 50 / 90 (it was the most expensive simulation per frame).
* **Streaming like GTA** (v0.34, `src/perf.js`, `src/tiles.js`, `src/main.js` fog): the world is never loaded whole. It streams in 256 m squares round you: full detail (buildings with shopfronts, trees, street furniture, parked cars) within 240 / 280 / 380 m on Low / Medium / High, simple stand-ins (terrain every 16 m, plain blocks for buildings) out to 520 / 700 / 950 m, and nothing beyond. Over the last third of that distance the haze thickens until the land melts into the sky, so you don't see where it stops (GTA San Andreas does the same with its fog and draw distance). Medium used to keep about 60 squares loaded, out to 1.1 km; now it's about 25. Cars, signs, road markings and street lamps are drawn over shorter distances to match. The brothers' Range Rovers (85,000 triangles each) give way to the ordinary low-detail SUV beyond 35 m, as GTA swaps a car for its low-detail model, and cast their shadow from a simple box; and on Medium the scene no longer writes a screen-sized normals buffer that only High's effects read. Measured in a test browser on the starting street on Medium: 1.18 million triangles a frame before this pass, 0.75 million after (2.85 million in v0.32).
* **Night streets** (v0.33, `src/lampGlow.js`; after GTW, github.com/galatolofederico/gtw, MIT): beyond where the lamp posts themselves are drawn, every street lamp in the loaded world is a warm glow at its lantern, so at night the roads show as chains of lights to the edge of the map. One draw call, nothing by day.
* **Weather in Dev** (v0.33): choosing a weather in the Dev panel holds it: rain stops within a few seconds of choosing Clear and doesn't come back, however long you play, until you pick **Auto**. Before, the choice faded in over about 50 seconds and the timeline took over again after three minutes, so it could rain again.
* **Police** (v0.40, `src/wanted.js`, as GTA V's wanted level): a patrol car on each of six beats plus foot patrols, attending crashes, breakdowns and people hurt (`src/police.js`). **Only killing someone brings them after you**: gunfire, a fight, robbing a shop, taking a car or knocking someone down doesn't. A killing seen by an officer or a police car puts them straight on to you; one seen by the public is phoned in (999) a few seconds later and they come to where it happened; nobody saw it, nobody comes. **Stars** (under the minimap): one for a killing and one more for each after (two for an officer), one more for shooting at the police. Up to **four stars** they're out to stop you, not kill you: **Tasers** on foot (you drop for a few seconds and they cuff you), **stingers** (spike strips across the road ahead, from two stars: your tyres are shredded), the **PIT** (a car comes alongside your back wheel and turns in, and your back end comes round), ramming, cutting in front of you, and **boxing you in** when you slow down, front, back and sides, before the crews get out and pull you from the car; from four stars, **roadblocks** of two cars across the road. At **five stars** they bring in everything (seven cars) and **armed response** officers in dark kit, who stand off and shoot: at you, or at your car and through its windows. **Seen and searching**: while a car crew or an officer can see you (a clear line through the town, about 110 m from a car, 75 m on foot) they come straight for you; out of sight for a few seconds the stars flash and they search round where you were last seen (the flashing circle on the minimap). Get out of the circle and stay unseen (indoors counts) and they lose you. The cars come by the roads on blue lights (traffic pulls over) and, once they're close with a clear line to you, are driven off their lanes through the same car physics as yours, so a ram or a PIT really shoves you (and for a moment overpowers your stability control, as a real PIT does). Stop, get Tasered, give yourself up (Use, when officers are close and there's nothing to get into) or get boxed in: **BUSTED**, out at the nearest police station (Reading, Loddon Valley, Wokingham or Bracknell) with a £150 fine. **Health** (the green bar): police rounds hurt and it comes back slowly once they stop; at nothing you're **WASTED** and wake at the Royal Berkshire or Wokingham Hospital with a £250 bill. Dev panel → Police: wanted level up, clear, heal (to try it without killing anyone). `tools/test/wanted.mjs` drives the scenarios in the game.
* **Emergency services** (v0.40, `src/emergency.js`), all over the map, for anyone, not just what you did:
  - **Ambulances** come to everyone left lying hurt or dead: shot and gone down, knocked out in a fight, knocked down by a car, hurt in a crash, killed. Someone hurt stays down until they come (a witness phones 999; nobody comes after you for a wounding, so it goes to the ambulance service, not the police). The ambulance comes on blue lights and pulls up near them; the two paramedics (green, in yellow-and-green chequered hi-vis) go round to the back, open the doors, draw out the wheeled stretcher at the deck's height, lower it on to its wheels and pump it up; one pushes, the other guides it over and they park it alongside the patient; they kneel and treat them, lift them on, wheel them back, swing it square to the doors and load it in head first (its legs folding), shut the doors, get back in and drive off (on blue lights if the patient's alive). A body stays where it fell until they've taken it away. Up to four ambulances are out at once.
  - **The fire brigade** comes to a car on fire (one smashed up badly enough by crashes or gunfire smokes, then goes up; now and then a parked car just catches) and to a crash with someone trapped. The engine stops short; three firefighters (dark tunics with yellow and silver bands) go to the lockers by the pump on the fire's side; one runs the hose out to the fire with the branch, the second backs him up on the line, the third stays on the pump; the jet arcs on to the car (water you can see, spray where it lands, steam off the fire, and the hiss of it: the rain recording, positioned at the car), the flames shrink and go out, they damp it down, make the hose up and drive off, leaving a blackened shell (cleared away once you're well clear). For someone trapped they work at the car with the cutting gear while the paramedics see to the driver.
  - The police wait at a scene until the paramedics have finished. Dev panel → Emergency response: injury crash, trapped occupant, vehicle fire, **Casualty nearby** (knocks out the nearest person, for the ambulance to come to).
* **Gore** (v0.41, `src/gore.js`, the wounds drawn by `src/humans.js`): a round through someone throws blood out of the exit side in a cone of droplets (fewer back towards the gun), with a mist that hangs a moment; the droplets fly, fall and leave spots where they land; there's a splash up the wall behind them (drips running down it) or across the ground, shaped by the way it flew; the wound itself shows on their clothes or skin where it went in and soaks outwards (two wounds a person); a body lies in a pool that spreads for half a minute; someone getting away hurt leaves drips. Head shots and shotguns throw more. How they die depends on the hit (`src/hitReactions.js`): a head shot drops them where they stand; a shotgun or a big round close in throws them off their feet; others go over backwards, down on to their knees and forward on to their face, or spin round and down sideways, sometimes with a stagger first and a twitch or two after. A knife leaves a short arc of blood and a wound.
* **Taking vehicles** (v0.41, `src/carjack.js`): any car on the road with someone at the wheel that's stopped or crawling (traffic in a queue, at the lights; every model, the supplied BMW X3 and M3, Volvo S60 and Mercedes EQC included) and any bike, e-bike, moped, scooter or motorbike with someone on it: Use (**Steal car**, **Take bike**...) and the brother runs to the driver's door (the right: British cars), yanks it open and drags the driver out on to the road, gets in and drives off; or boots the rider off and gets on. They pick themselves up and run. Not buses, police cars, ambulances, fire engines, a taxi on a job, or the brothers' own cars.
* **Bikes in a crash** (v0.41, `src/carjack.js`): run into someone on a bike, moped or motorbike and they're thrown off the way the car was going (hurt badly from about 20 mph, and the ambulance comes; killed by you from 36 mph); the bike goes over on its side and slides and spins to a stop in a spray of sparks. Pick it up and ride it if you like.
* **Crashes and damage** (v0.41, `src/carPhysics.js`): the dents are as before, but what makes a car smoke (and in the end burn) is its engine (`v.eng`), worn mostly by hits to the front: it takes three or four hard crashes, not one. A car you hit takes it as if braced (very little bounce, its wheels locked and scrubbing), so it lurches a few metres and slews to a stop instead of shooting off down the road, and the front of yours crumples and takes much of your speed; big hits throw up dust and radiator steam and stretch the moment for a split second.
* **Taxis and Kerb** (v0.40, `src/taxis.js`, `src/phone.js`): cabs (black, white and silver hackney carriages with the lit TAXI sign on the roof, about one car in six in a town centre) work the streets. One coming along towards you: Use (**Hail taxi**) and it pulls in beside you; get in the back (Use) and choose where to on the phone. Or book on the **phone** (D-pad up, N, or the Phone button; Circle or Back to come out): **Kerb** offers your waypoint, home and the nearest pubs, food, shops, stations, petrol stations, districts and landmarks, with the distance by road, the time and the fare (£3.20 to start, £1.75 a km, £5 at least); Request Kerb and a driver is sent from a few streets away (their name, the car and its Reading registration on the phone, the car green on the minimap); it pulls up beside you with its hazards on; Use gets you in the back. It drives you there through the traffic, with the camera behind it; **Stop here** (Use, or the phone) lets you out at the next bit of kerb for what's on the meter, and **Skip the journey** takes you straight there. You're let out on the kerb side and the fare comes out of your cash. No driver picks you up while the police are after you. The phone also has the Road Atlas, the radio (when there's one to hand) and the bank (both brothers' cash and your last rides).
* **Weather and light**: one clock and weather timeline for the whole map, saved across relaunches. Raymarched clouds are lit by the same sun, cast moving shadows on the streets, and drift with the wind. Rain is kept out from under roofs, canopies and shelters. Roads darken and turn reflective, with puddles and light streaks, then dry gradually. Dawn, dusk and night drive the street lamps, lit windows and shop fronts, and vehicle lights.
* **Radio** (v0.42, ChatGPT's `src/radio.js`; `docs/RADIO.md`): in any car (D-pad Left, the Radio button or U) and on the TV stand at home. **United Road FM** plays 15 of the owner's songs, from The United Road (2026 Studio Remaster) and Manchester Is Red to Oh Ah Cantona and Don't Tap the Glass; **Green County Talk** has Theo Von's childhood stories (20 minutes). The tracks were never in the earlier APKs (only the wheel was), which is why it said *Audio unavailable*. Every track is levelled to the same loudness, each car and the home keep their own station, and a station picks up where you left it, on the phone too (the track is read into memory, where it can seek).
* **TechZone** (v0.43, `src/techShop.js`, `src/techCatalogue.js`, `src/interiorPlan.js` gadget): the gadget, tech and accessory shop, one in every town, all alike: Reading's is a unit in The Oracle, and Caversham, Earley, Lower Earley, Woodley, Winnersh, Wokingham, Bracknell and Twyford each have one on the shopping street (real shop buildings from the map, picked by `tools/interiors/gadget.mjs`). They're on the Road Atlas under Shops and TechZone. Inside: a demo drone turning on a plinth, display tables, wall bays of stock, a promo screen and staff at the tills. At a till (Use: **Shop at TechZone**) you buy the **Kestrel T3 camera drone** (£899) and its accessories: spare propellers, a high-capacity battery (+45%, about 45 minutes), propeller guards (it shrugs off knocks) and a long-range antenna (25 km of video link). New stock is one line in `src/techCatalogue.js`.
* **The drone** (v0.43, `src/drone.js`, `src/droneHud.js`, `src/droneModel.js`, `src/thermal.js`, `src/droneSky.js`): the Kestrel T3 is flown in first-person view all over the map, up into and above the clouds. It's a real quadcopter: 820 g with 3.4:1 thrust, drag, prop wash, ground effect, wind and gusts, a 240 Hz physics step and a flight controller with GPS position hold. **CINE** (5 m/s, silky), **NORMAL** (12 m/s) and **SPORT** (21 m/s, 45° tilt) fly level and stop when you let go; **MANUAL** is full acro (rates and expo, flips and rolls on the sticks, no self-levelling). There are three views: **FPV** (the gimbal camera, tilt it up or down), **chase** and **pilot** (from where you stand). The cameras are **normal**, **thermal (white-hot)** and **thermal (ironbow)**: people, animals and engines glow and the sky is cold, with the temperature under the crosshair. The OSD shows height, speed, distance, a horizon and compass, a radar, battery and video signal. It crashes into walls, trees, roofs, cars and people (it can break its props; it flips itself back over with turtle mode), ditches in water, and has **Return to Home** (climbs over the roofs, flies back and lands beside you), auto-landing on a flat battery and a failsafe on lost signal. High up the whole county is drawn out to the horizon; through the cloud base the picture whites out, and above it a sunlit sea of cloud spreads below under a clear sky. Its motors are a real recording of a drone hovering, pitched by each pair of props. **Launch**: the **Fly drone** button, **G**, D-pad right, or the phone's **Drone** app. **Touch**: two floating sticks (Mode 2: left throttle and yaw, right pitch and roll), Take off / Land, Home, Camera, Mode, View, Exit and the tilt slider. **DualShock**: left stick throttle/yaw, right stick pitch/roll, Cross take off / land, Square camera, Circle Return to Home, Triangle exit, L1 / R1 mode, L2 / R2 tilt the camera, D-pad left / right view, D-pad up level, down straight down, R3 back to the usual tilt (rumble on knocks and crashes). **Keyboard**: W/S climb, A/D yaw, arrows or IJKL fly, Space take off / land, R home, T camera, M mode, V view, Q/E tilt, G or Esc exit.
* **The phone** (v0.43, `src/phone.js`): an **HONOR Magic7 Pro**: punch-hole screen, a clock and weather widget, and apps for Kerb, the Road Atlas, the **Drone** (Kestrel Fly: choose the mode and camera, then Fly), TechZone, the radio (in a car or at home) and your bank balance.
* **Fishing** (v0.45, `src/fishing.js`, `src/fishData.js`, `src/fishModels.js`, `src/fishingHud.js`): a proper fishing game on the map's real fishing lakes, each with the fish the fishery holds (see `docs/SOURCES.md`):
  - **The waters**: **South Lake**, Woodley (South Lake Angling Society, season ticket; carp to 39 lb, pike, tench, perch, roach and rudd; the western end is closed), **White Swan Lake**, Dinton Pastures (day ticket from the car-park machine; carp to 54 lb, pike 34 lb, bream 18 lb, tench, perch, roach, rudd; barbless), **Black Swan Lake**, Dinton Pastures (specimen syndicate; carp to 65 lb round two big islands, big bream, tench, pike, perch; net and mat required), and **Canberra** and **Orrell Lakes**, Charvil (the Charvil Complex: specimen carp and tench on Canberra, a pleasure water with ten swims on Orrell's west bank). Each has numbered pegs (posts on the bank), lily beds, real depths and its islands; they're on the Road Atlas under Fishing lakes and in the phone's Angler app.
  - **The gear** (TechZone): a float rod (4 lb line, rigged with a waggler and a size 16 hook), a carp rod (12 lb line, rod pod and bite alarm, 3 oz lead and hair rig) and a lure rod (braid and a wire trace, with a spinner); a landing net, an unhooking mat and a bait catapult; spare hooks, floats, hair rigs, leads and lures; maggots, sweetcorn, boilies, worms and bread. Tackle goes now and then, as it does: a fish that snaps you takes the hook and float (or lead and rig, or lure), a cast forced too hard cracks off, a snag in the lilies or an island's trees can cost a rig, a pike bites through anything but wire, and a hook goes blunt after a dozen fish. Tie on a new one from your spares in the tackle box.
  - **Casting**: hold to swing the rod back (a meter round the button: full power before it goes off; hold too long and the cast is wild), let go to cast; aim along the bank (a ring on the water shows where it'll land, red if that's a bank or an island, and the screen says how much open water is ahead); feather the line as the rig drops to stop it short and land it without a tangle (an unfeathered carp rig often tangles and catches nothing); clip the line to hit the same spot every cast. The float rod casts about 30 m, the lure rod 45, the carp rod 90-100.
  - **Bites**: each species wants its own bait, place (lilies, islands, margins, deep water) and time of day, and the weather counts; loose feed (by hand to 13 m, a catapult to 40) draws them in and a lead splashing in puts them off for a while. The float dips and then goes under (tench lift it first), the carp alarm bleeps and then screams off, a lure is hit as you wind. Strike in the take: too soon pulls it out of their mouths, too late and the bait's gone (a carp on the bolt rig often hooks itself).
  - **The fight**: a real line (breaking strain and stretch), a rod that bends and cushions, and a clutch that gives line at the drag you set. Carp run for the snags, tench bore for the lilies, pike shake their heads and jump, bream come in like a wet sack. Wind when it lets you, pump with the rod, side strain to steer it out of the lilies and away from the islands, keep it tight or the hook drops out (likelier with Dinton's barbless hooks). Tired fish come up and roll: draw it over the net (small ones swing in). Weigh it, see your personal bests, hold it up for a picture, put it back.
  - **Controls**: touch (the big button is Cast, Feather, Strike and Net in turn; hold Reel, sliding up to wind faster; drag on the left to aim and for side strain), keyboard (Space to cast, feather and strike, R to wind, A/D aim, Z/X clutch, E net, B feed, T tackle, C clip, Y picture, G pack up), and DualShock / DualSense: hold R2 to swing back and release to cast, R2 or L2 to feather, R2 to wind (squeeze harder to wind faster), Cross or a flick back on the right stick to strike, Cross to net, left stick to aim and side strain, L2 to lift and pump, L1 / R1 the clutch, Square tackle, Circle feed, D-pad up clip, left / right bait, down rod, Triangle pack up. The pad buzzes with the alarm and pulls with the fish, and over WebHID a DualSense's R2 stiffens as the line comes tight.
* **Sound**: recorded and spatial. Rain changes under a canopy or inside a car; there's wind and leaves, engines and wet-tyre hiss, footsteps by surface, crowd murmur, crossing beeps, horns and two-tone sirens.

## Build

```bash
npm install                 # three 0.186.1, esbuild
npm run build               # src/ -> www/app.js + www/worker.js
npm run serve               # http://localhost:8080
npm run apk                 # signed dev APK -> builds/ (needs JDK 17+ and Android SDK 35; see tools/android/build.sh)
npm run test                # unit tests (node --test, tools/test/unit)
bash tools/shadercheck/run.sh   # every material on WebGL2 (GLSL errors) and WebGPU (WGSL validated with naga, vertex-buffer limits)
```

### Rebuilding the world data

```bash
pip install osmium pyproj shapely numpy pillow
# put uk_os_OSTN15_NTv2_OSGBtoETRS.tif (cdn.proj.org) in pyproj's data dir for OSTN15 transforms
mkdir -p data && curl -o data/south_east.osm.pbf https://download.openstreetmap.fr/extracts/europe/united_kingdom/england/south_east-latest.osm.pbf
python3 tools/pipeline/extract_osm.py data/south_east.osm.pbf data/berks.osm.pbf
python3 tools/pipeline/fetch_terrain.py data          # EA LIDAR DTM via WCS, 4 m
npm run world                                          # tiles, network, overview map, manifest
python3 tools/pipeline/verify.py data www/world docs/verification.json
python3 tools/pipeline/report.py                       # docs/COVERAGE.md
```

### Acceptance run

`xvfb-run -a node tools/test/acceptance.js docs/captures` (with `npm run serve` running) drives the game with real touch events. It launches into Woodley, walks into buildings, crosses at a signal, watches a bus and a pedestrian at Cemetery Junction, parks and swaps brothers, drives under the A3290, cycles the weather, waits out a police response, resumes from a save and checks that no mission UI appears. It writes screenshots, a video and `acceptance.json`.

## Layout

```
src/            runtime (ES modules): main/app, tiles + tileWorker, materials, sky, weather, atmos,
                network, traffic, signals, peds, police, services, player, characters, vehicles,
                landmarks, hud, input, audio, save, perf, wildlife (species, sim, models)
www/            static app (index.html, hud.css, built app.js/worker.js) and world/ data
tools/pipeline  geodata pipeline (extract, terrain, build_world, canopies, fit_ll, verify, report)
tools/android   WebView wrapper (virtual https origin, legacy-save hand-over, perf export) + build.sh
tools/test      touch-driven acceptance run
legacy/         v0.3–v0.5 prototype (business/mission code, old map extract and native wrapper)
```

Map data © OpenStreetMap contributors (ODbL 1.0); `www/world/` is the distributed derived database. Terrain contains public sector information licensed under the Open Government Licence v3.0 (Environment Agency LIDAR).
