# Asset and source register · v0.6.0

Every input that ends up in the game or the APK, with its licence, date and use. Generated data can be rebuilt from these inputs with `tools/pipeline/` (see the README).

## Geographic data

| Source | Licence and attribution | Version / date | Coverage | Used for | Confidence |
|---|---|---|---|---|---|
| OpenStreetMap, South East England extract (`south_east-latest.osm.pbf`, download.openstreetmap.fr, md5 `b9fde87b30fc4a58dfc25b42e75b23c3`) | ODbL 1.0, “© OpenStreetMap contributors”. `www/world/` is a derived database and is distributed under ODbL. | Replication timestamp 2026-11-19T02:11:32Z | Cut to lon −1.10…−0.70, lat 51.385…51.52 (`tools/pipeline/extract_osm.py`; the world is the study area lon −1.005…−0.725, lat 51.385…51.485 plus a corridor along the M4 from J12 to J8/9) | Building footprints and tags, roads and lanes, bridges and layers, traffic signals, crossings, bus routes and stops, landuse, water, railways, barriers, street lamps, trees, shop names | Measured geometry as mapped. Attribute completeness is in docs/COVERAGE.md |
| Environment Agency LIDAR Composite Digital Terrain Model 1 m, WCS `Lidar_Composite_Elevation_DTM_1m` | Open Government Licence v3.0, “Contains public sector information licensed under the Open Government Licence v3.0. © Environment Agency copyright and/or database right.” | Fetched 2026-11-22, extended 2026-11-25 | BNG E 463000–491000, N 165000–181000 at 4 m posting (`tools/pipeline/fetch_terrain.py`, extended by `tools/pipeline/extend_terrain.py`) | Terrain heights, road and bridge-end heights, building bases | Measured (bare-earth LIDAR); resampled to 4 m |
| Environment Agency LIDAR Composite DSM 1 m, last return, WCS `Lidar_Composite_Elevation_LZ_DSM_1m`, with the 1 m DTM above | Open Government Licence v3.0, “Contains public sector information licensed under the Open Government Licence v3.0. © Environment Agency copyright and/or database right.” | Fetched 2026-11-23, re-measured 2026-11-25 | Every 1 km block holding a building in the world (BNG E 463000–491000, N 165000–181000; `tools/pipeline/lidar_buildings.py`); not stored | Per-building wall height, roof type, roof height and ridge direction (DSM − DTM inside each OSM footprint) | Measured; one roof per footprint (see COVERAGE) |
| AWS Terrain Tiles (Tilezen/Mapzen, EU-DEM 30 m over this area) | Attribution per tilezen/joerd docs (EU-DEM: Copernicus/EEA) | Static dataset | Void fill only | Not needed for this area: 0 voids | – |
| OpenStreetMap, city centres of London, Bristol, Liverpool and Manchester (regional extracts, download.openstreetmap.fr) | ODbL 1.0, “© OpenStreetMap contributors” | Fetched 2026-12 | The four city islands (`docs/CITY-ISLANDS.md`) | Streets, buildings, water, landmarks' outlines and names | Outlines good; heights and materials are often missing |
| Overture Maps Foundation, buildings theme (includes Microsoft building footprints) | ODbL 1.0, “© OpenStreetMap contributors, Overture Maps Foundation, Microsoft” | Fetched 2026-12 | The four city islands | Building heights the map leaves out | Estimates, a few metres either way |
| AWS Terrain Tiles, zoom 15 (Environment Agency LIDAR over England) | Attribution per tilezen/joerd docs; “© Environment Agency copyright and/or database right”, Open Government Licence v3.0 | Static dataset, fetched 2026-12 | The four city islands | Ground heights at 4 m posting; the shores, quays and airfields are drawn in | Good inland; edges are invented |
| OSTN15 NTv2 grid (`uk_os_OSTN15_NTv2_OSGBtoETRS.tif`, cdn.proj.org) | Ordnance Survey; free to use, distributed via PROJ-data | PROJ-data | GB | WGS84 → British National Grid transform in the pipeline | Sub-metre transform |
| Historic England, list entry 1001641 (cited in the v0.5 hand-off, docs/CITY-DESIGN.md, as describing the two lodges and Bath-stone carriage arch) | Historic England list text | Not re-checked in this session | Cemetery Junction | Design reference for the arch/lodges model; no dimensions taken from it | Reference description only |
| Reading Museum, “Our building history” (cited in docs/CITY-DESIGN.md) | Website text | Not re-checked in this session | Reading Town Hall | Design reference: Waterhouse clock tower, terracotta, contrasting local brick | Reference description only |

## Characters

**Cal (v0.99.4)** is the project owner's own Meshy character ("Crimson Wings": a crimson track jacket, dark jeans, white trainers), supplied as an FBX with its textures. It was reduced from 597,000 to 32,000 triangles in Blender, rigged by Meshy's auto-rigger and given 24 animations from Meshy's animation library (idle, walk, run, sprint, swim, jump, fall, jabs, punch combos, kicks, guard, hit reaction, death, sitting, phone calls, fidgets, a dance and more), all through the owner's Meshy account. `tools/characters/prepare-meshy-hero.mjs` merges them into `www/characters/cal.glb` under the game's clip and bone names, with finger anchors for the arm IK. He replaces the earlier hero model; the name and voice are unchanged. In v0.99.5 he got 16 more from the same library on the same rig: a brisk walk, a limp and an injured stagger, a drunk walk, a crouch walk, a running jump, a vault, a vault with a roll, a slide, a run-jump-roll (its roll used for landings), a wall flip, a backflip, a jump to grab a wall, a wall climb and a drink. His two riding clips ('ride' on a motorbike, 'ride_cycle' pedalling) were posed for this project on his rig in Blender (`tools/characters/ride_meshy.py`, from the library's sit pose). In v1.1.3 he got 37 more from the same library: a sneaking crouch walk and a crouch idle; a jab, cross, hooks, uppercuts, an overhand, a flurry, an elbow and a knee; high, roundhouse, push, step-in and front kicks; five slips and a feint; four hit reactions; two knock-downs, being blown back by a blast, a fall forward, a fall on his backside and a shot-and-fall; and three ways of getting up. His hands were also given finger joints, skinned to his own mesh in `prepare-meshy-hero.mjs`, so they close round a grip. In v1.1.4 he got six board clips, posed for this project on his rig in Blender (`tools/characters/board_meshy.py`, from the library's horse-riding and prone poses): riding a skateboard, a tuck, pushing, an ollie, a bail, and lying on a surfboard paddling. In v1.2.7 his run became one of Meshy's library runs (chosen by the project owner from eight tried in game), with a second library run for running with a weapon out. In v1.3.7 he got a ladder climb ("Ladder Climb Loop") from the same library on the same rig, bought through the owner's Meshy account and added with `tools/characters/add-meshy-clip.mjs` (the clip as downloaded is in `source-assets/supplied/characters/meshy-anims/ladder_climb.glb`). The police on foot run, vault, climb, roll, slide and climb ladders with his clips, retargeted on to the street characters' rig in Blender 5.2 by `tools/characters/fight_retarget.py` into `www/characters/chase_rig.glb`. In v1.3.8 three clips from the project owner's earlier Tripo model of the man in the tracksuit (`source-assets/supplied/characters/man_in_tracksuit_3d_model1.glb`) were retargeted on to his rig in Blender 5.2 by `tools/characters/tripo_to_cal.py`: a run up a wall on to the top (`climb_up`), a hop down off a ledge (`jump_down`) and a front handspring (`flip_front`); the first two also go on to the street rig for the police on foot. Also in v1.3.8 the project owner made 20 clips from Meshy's library on Cal in their own Meshy account and uploaded them (`source-assets/supplied/characters/meshy-anims/crimson_wings_20261205_animate.glb`, Mixamo bone names); six went on to his rig by the same script: a diagonal wall run (`wall_run`, his push off a wall), a jump down from a wall (`drop_wall`), climbing down a wall (`climb_down`), stepping on to a ladder (`ladder_on`), and a running hurdle and a quick one (`hurdle`, `hurdle_quick`). All but the wall run and the slow hurdle go on to the police too.

`www/characters/cal.glb` is Cal, the playable character (Leon's model, `leon.glb`, was removed in v0.47 when the game went to one character). It was supplied by the project owner as a Tripo-generated model with its animation set, and was processed with `tools/characters/prepare-hero.mjs` (see `docs/CLAUDE-CHARACTERS.md`).

Everyone else on the street is drawn by the crowd renderer (`src/humans.js`). Four in five ordinary pedestrians are one of the fourteen people of **"Citizen NPC Pack 1 Character Lowpoly Mobile"** by 00amza (https://sketchfab.com/3d-models/citizen-npc-pack-1-character-lowpoly-mobile-711ee48bcf80426bbf98ad01e1b9da1c), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). This work is based on that pack: `tools/characters/bake-citizens.py` merges each citizen's body and head, brings the A-pose arms down to the sides, fits every vertex to the crowd's skeleton and packs the textures into one atlas (`www/characters/citizens.bin`, `.json`, `.jpg`). The source pack is kept in `source-assets/incoming/`.

## Vehicles

`www/vehicles/rangerover.glb` is the brothers' Range Rover. It is a Tripo-generated model supplied by the project owner, processed with `tools/vehicles/prepare-car.mjs`: the body merged into one mesh, the four wheels split out about their axles, and the textures resized. The game draws it with `src/heroCars.js`, scaled to 4.95 m. The Range Rover name and badging belong to Jaguar Land Rover; the project uses them for the owner's private game.

Part of the traffic is **"Generic passenger car pack"** by Comrade1280 (https://sketchfab.com/3d-models/generic-passenger-car-pack-20f9af9b8a404d5cb022ac6fe87f21f5), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). This work is based on that pack: `tools/vehicles/bake-car-pack.py` turns each of its ten cars to the traffic renderer's frame, measures its axles, corrects its inside-out normals, drops its wheels (the game draws its own) and packs the bodies and lamps into one atlas (`www/vehicles/carpack.bin`, `.json`, `.jpg`).

**Dirt bikes (v1.1.4).** The five dirt bikes in `www/props/bikes/` (orange, green, red and white, a blue scrambler, black and yellow) were generated from text prompts with Meshy's text-to-3D through the project owner's Meshy account, then made game ready by `tools/props/meshy_game.py` (scaled, decimated, textures shrunk, the tyres and rims split off about their axles to spin and steer). `src/glbBikes.js` draws them.

**Meshy cars (v1.3.3).** The W16-style hypercar, the luxury saloon and the luxury grand tourer in `www/vehicles/meshycars.*` were generated from text prompts (no badges, logos or plates) with Meshy's text-to-3D through the project owner's Meshy account; they were remade from scratch at high quality (Meshy-6, 300,000 triangles with PBR maps), and those generated models are in `source-assets/supplied/cars/meshy-hq/` (the first, lower-quality generation is gone). `tools/vehicles/bake-meshy-cars.sh` makes them game ready: the tyres and rims cut away for the game's own wheels, the lamps found, and each car's paint keyed in its texture so the game can respray it. In v1.3.6 their windows, which Meshy paints into the texture, are found texel by texel in Blender 5.2 (inside the glasshouse, window-coloured, not the mirrors, a dark roof or a carbon spine) and baked into the red of each car's metal-rough map, which the game's car shader cuts each window by, so they are tinted glass to the texture's own outline and the respray leaves them alone. Also in v1.3.6, the **orange supercar** (`orange_super`, a McLaren-style car with no badges in the game) was supplied by the project owner as a Meshy AI model (`source-assets/supplied/cars/meshy-hq/orange_super.glb`) and baked the same way with its own textures; its tail lamps, painted pale, are tinted red in its texture so they light as tail lamps.

**Title and loading screens (v1.3.5).** The *Run the County* home screen artwork (`www/menu/home.webp`, from `source-assets/supplied/menu/run-the-county-home-2.png`) and loading screen artwork (`www/menu/loading.webp`, from `source-assets/supplied/menu/run-the-county-loading.png`) were supplied by the project owner; they replace the v1.3.3 title art and the old menu backdrop (`county-menu.webp`).

## Props

**Car dealerships (v1.3.4).** The three dealership buildings in `www/props/dealers/` (`prestige.glb`, a glass showroom with turntables, a reception and a lounge; `motors.glb`, an approved-used showroom with its preparation workshop; `lot.glb`, a back-street lot's portakabin, signs and junk) were modelled for this project in Blender 5.1 by `tools/dealers/build_dealers.py`, and every texture they use, with the forecourts' porcelain tiles, tarmac, the lot's cracked yard and its chain-link, is drawn procedurally by `tools/dealers/textures.py` (no third-party art). `tools/dealers/build-dealers.sh` rebuilds them all. The dealers' names are invented. The sixteen plots are surveyed from the game's own OSM road network and land data (ODbL) by `tools/world/place_dealers.mjs` into `src/dealerSites.js`. The signs, flags and price cards are drawn at run time (`src/dealers.js`), and the cars on sale are the game's existing cars (`src/dealerData.js` has the catalogue and its UK prices).

**Boards and the skatepark (v1.1.4).** The three skateboards and three surfboards in `www/props/boards/` and the eight skatepark pieces in `www/props/skatepark/` (a halfpipe, a mini pipe, a corner bank, a bowl, a pyramid, a stair set, a kicker and a flat bar) were generated from text prompts with Meshy's text-to-3D through the project owner's Meshy account and made game ready by `tools/props/meshy_game.py`, which also samples each piece's riding surface into the height field in `src/skateparkFields.json`. The park's slab, deck, bank and funbox are drawn in code (`src/skatepark.js`).

**Meshy props and characters (v1.6.8).** The project owner's Meshy models from `source-assets/supplied/meshy/` (branch `add-meshy-weed-models`) and two uploaded characters, made game ready in Blender 4.0: the builder and the woman in the lace top (`www/characters/builder.glb`, `lace.glb`), rigged on the street characters' skeleton by `tools/characters/meshy_npc_blender.py` and walking among the pedestrians; the platform train (`www/props/trains/cab.glb`, `mid.glb`, `tools/props/meshy_train_blender.py`) for the cars you see up close; two forecourts with their kiosks cut away (`www/props/fuel/`, `tools/props/meshy_forecourt_blender.py`); two road bikes and a motocross bike (`www/props/bikes/cbr600.glb`, `superbike.glb`, `mx_blue77.glb`); the jet ski, the battleship and the F-16 (`www/props/boats/jetski.glb`, `battleship.glb`, `www/props/aircraft/f16.glb`, turned to the game's axes by `tools/props/meshy_orient_blender.py`); the UFO (`www/props/ufo.glb`); and at Sonning House the shepherd dog, two footballs, three alloy wheels and the goal's net (`www/props/estate/`, the net remeshed by `tools/props/meshy_net_blender.py`). The rest go through `tools/props/meshy_prop_blender.py`, which welds each model's texture islands before decimating so they keep their textures. Not used: the EconoGas forecourt (it carries a real oil company's logo) and the footballer in a real club's kit (a real player's likeness).

`www/props/traffic-cone.glb` is the Traffic Cone from **Crayon City Complete v1.2.0** (Crayon), used under the Crayon City Props Asset License v1.1 (`www/props/CRAYON-LICENSE.txt`: free use in games, attribution appreciated). The police set cones out behind crashes and breakdowns (`src/cones.js`).

The four real cars, **2014 BMW X3**, **2016 BMW M3 (F80)**, **2019 Volvo S60** and **2023 Mercedes-Benz EQC** by ActsOfDoge (Sketchfab, Sketchfab Standard licence: use in all types of derivative works), are simplified with gltfpack and baked by `tools/vehicles/bake-real-cars.py` into `www/vehicles/realcars.*`. The bus stops use the kit's **Bus Shelter** and **Bus Stop Sign** (`www/props/`, `src/kit.js`), under the same Crayon licence as the cone.

The five sports cars, a classic **Porsche 911**, an **Audi TT RS**, a **Maserati GranTurismo**, the **Jaguar XKR GT2** racer and a **Mercedes-Benz G-Class (AMG G63)**, were supplied by the project owner (as a .blend, an .fbx game-ready model, an .fbx, an .obj and a .glb with its texture; the G-Class texture is the "SlowPoly" free download's). Their licences were not supplied with them; they are used as the project owner's assets. `tools/vehicles/sportcars_blender.py` (Blender 5.1) and `tools/vehicles/bake-sport-cars.py` turn them into `www/vehicles/sportcars.*`: decimated to about 14,000 triangles a car, the Maserati's missing mirrored half put back, the tyres taken off (the game draws its own wheels) and every part sorted into paint, glass, lamps and trim with flat colours (only the G-Class keeps its texture). Not used: `car1.max` and the Nissan GT-R (3ds Max and Maya scene files nothing outside those programs can read; an export to .fbx, .obj or .glb would bring them in), the basketball post (.max), and the Kawasaki Ninja and the bicycle (the game's two-wheelers are drawn with their riders by its own procedural models, which a mesh doesn't fit yet).

The **fire engine** (v0.99.3) was supplied by the project owner as a .blend and an .fbx (a free download of a Cape Town pump). Its textures were not included (both files point to image files that weren't supplied), and its markings were for another city's service, so it is repainted here: `tools/vehicles/fireengine_blender.py` (bpy) reads its body and fittings, and `tools/vehicles/bake-fireengine.py` scales it to 7.6 m, measures its wheels and paints an original livery for the game's fictional **Green County Fire & Rescue Service** (red with a yellow/red Battenburg band, a crest, "FIRE & RESCUE" on the cab doors and mirrored on the front, rear chevrons with "KEEP BACK", a white roof with the call sign G21, aluminium locker shutters). Its roof lamps are blue beacons. Output: `www/vehicles/fireengine.*`. The modeller's signature object is left out. No licence was supplied with it; it is used as the project owner's asset.


The race routes in `www/world/races.json` are built from the game's own OSM road network (ODbL) by `tools/racing/build_races.mjs`.

The v0.65 supplied models (all archived in `source-assets/supplied/`, with an index of what each is and where it is
used): the **Ferrari F40**, a **Lamborghini-style supercar** ("Lambo Car", from a low-poly car pack) and a **Jeep
Renegade 2016** (with its texture) are `www/vehicles/supercars.*`, made by `tools/vehicles/bake-new-cars.sh` (the
Jeep's ASCII FBX read by `tools/vehicles/fbxascii2obj.py`, then the sports cars' Blender and bake stages). The
**CouchSet01** sofas and armchair, the **Cozy Living Room** free pack's coffee table, floor lamp and plant and a
**black leather chair** are `www/interiors/furniture.json` (`tools/interiors/furniture_blender.py`), and a **wheelie
bin** is `src/binMesh.js` (`tools/interiors/bin_blender.py`). Their licences were not supplied with them; they are
used as the project owner's assets.

The v0.95 supplied models (also in `source-assets/supplied/cars/`): a **Mitsubishi Fuso Canter** box truck (OBJ, no
materials) and a **Bentley Mulsanne** (FBX, with its diffuse, body-mask and roughness textures) are
`www/vehicles/trucks.*`, made by `tools/vehicles/bake-trucks.sh` (`tools/vehicles/trucks_blender.py`, then the sports
cars' bake). Only the Canter's cab and chassis are used, as the armoured cash truck; its roller-shutter box is replaced
by the steel strongbox built in `src/cashVanModel.js`. A second box truck (`box_truck_fbx.zip`) is archived but not
yet used. Their licences were not supplied with them; they are used as the project owner's assets.

The v0.93 supplied models (archived in `source-assets/supplied/props/`):
* A **cash machine** (`ATM.fbx`, supplied twice, identical) is `www/props/atm.glb`, cut from 19,106 to 3,000 triangles.
* A **safe**, shut and open (`safe_close.fbx`, `safe_open.fbx`, and the same as OBJ in `safe_obj.zip`), is `www/props/safe_closed.glb` and `safe_open.glb`.
* A **backhoe loader** (`Backhoemediumpoly.fbx`, without its ground plane and tree stumps) is `www/props/backhoe.glb`, cut from 566,556 to 24,000 triangles.
* All were converted by `tools/props/convert_blender.py`, using Blender 5.1's Python module.
* A 3ds Max file of the cash machine and a material texture (`grb391_f.jpg`) were also supplied; they aren't used.
* Their licences were not supplied with them; they are used as the project owner's assets.

The other supplied packs in `source-assets/incoming/` (the AmiPolyGon forest pack and the Crayon trees, too cartoon-like beside the game's trees; the Designersoup low-poly cars, fantasy and off-road styles; the rest of Crayon City) are archived there and not in the game.

## Hands, guns, Zombies, Drop Zone and airlines (1.8.91)

Everything below was made for this game by the scripts named, except where a source is given.

* **First-person hands** (`www/characters/fparms.glb`): shaped from the **Blender Studio Human Base Meshes** (CC0). Unwrapping, skin, sleeves and joints by `tools/characters/hands58/`.
* **Guns** (`www/weapons/*.glb`, `www/weapons/tex/`): 36 models built in Blender by `tools/weapons/guns58/`. They replace the Quaternius models of the same file names.
* **Infected and Blackmoor Works** (`www/characters/zed/`, `www/interiors/works/`): sculpted, painted and baked by `tools/characters/zed58/`. Some moves come from the CMU motion capture already in the game.
* **Jumpers** (`www/characters/para*`, `lad_*`): `tools/characters/para58/`.
* **Drop plane** (`www/props/drop/`) and **airliners** (`www/props/air/`): `tools/world/drop58/` and `tools/world/jets58/`. The airline names and liveries are parodies made here; no real logo is used.
* **Sounds** (`www/sfx/works58.ogg`, `drop58.ogg`, `jets58.ogg`): made from nothing by `build.py`, `dsnd.py` and `jsnd.py`. The voices in them were generated with Fish Audio.
* **Old Trafford** was modelled from published descriptions and dimensions. The lettering in the south stand's seats is from recollection and may differ from the real one.

## Night Bus, open-world outbreak, knives and new voices (1.8.92)

Everything below was made for this game by the scripts named.

* **Depots, buses and night streets**: built in code by `builds/1.8.92-dev-59/src/` (`depot58.js`, `bus58.js`, `busprops58.js`, `city58.js`). The bus routes follow the city roads already in the game (`tools/world/lastbus59/`). A gameplay video supplied by the owner was used as a reference for the mood; no files from another game are used.
* **Night Bus sounds** (`www/sfx/lastbus/`): made from nothing by `tools/audio/lastbus59/bank.py`. The announcer and drivers were generated with Fish Audio.
* **Knives** (`www/weapons/`): modelled in Blender by `tools/weapons/knives59/`.
* **New lines** for the main character and the people in the street (`www/audio/cal/`, `www/audio/barks/`): generated with Fish Audio from `tools/audio/scripts/`.

## Street people and local voices (1.8.90)

The people on the street from 1.8.90 (`www/characters/crowd58.*`, `crowd58m.*`; built by `tools/characters/crowd58/`): 58 bodies, dressed and posed for this game from **"Citizen NPC Pack 1 Character Lowpoly Mobile"** by 00amza (CC-BY-4.0) and the owner's supplied character packs. Their 109 moves are cut from the **CMU motion capture database** ("The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.") and the **100STYLE** dataset by Ian Mason, Sebastian Starke and Taku Komura (CC BY 4.0). The game shows these credits under Settings, Credits (`www/sfx/CREDITS.txt`).

The 664 local street lines (London, Liverpool, Manchester, Bristol and the county) were generated with Fish Audio by `tools/audio/city_vo.py` from `tools/audio/scripts/street_cities.py`, which names the voice models.

## Voices (v0.69)

Every spoken line (`www/audio/vo/`, `www/audio/radio_dj/`, `www/audio/barks/`) was generated with Fish Audio's text-to-speech API (https://fish.audio, model `s2.1-pro-free`) on 30 November 2026 by `tools/audio/fish_vo.py`, from the scripts in `www/data/vo/`, with these voice-library models:

* Dez `2dce723ccdb24788a6b982cac31f0ff1`
* Kez `fa0e8bf1078d4e86bc86f18a2f32bb41`
* Brian `12b9cf3b5adf4071a123c19cba476437`
* Smudge `d33bd87d47a04c2eada3c5438047e32d`
* police `3a0ee8957c9340b1bdeea180d72692a4`
* Gaz `ad23ebb32d354adb86ce1cdeac331292`
* customers and the street: `bebd3797…`, `704c5fae…`, `7c071b60…`, `8edb4df6…`, `c6c73aec…`, `6d5bb0ac…`, `a458fc68…`, `b5106807…`

The full IDs are in the tool. The scripts are original to this project. Voices that name or imitate real people were avoided.

**BLC Berkshire and Shart Berkshire (v0.99.4).** Two parody stations, written for this project and voiced with Fish Audio (tools/audio/fish_vo.py `blc` and `shart_dj`). BLC's phone-in, *Two Sides, No Middle* (scripts in tools/audio/scripts/blc_ep*.py), has a right-leaning and a left-leaning presenter, made-up callers and made-up politicians: every person in it is invented and the politicians are parodies of types, not of anyone real. Its jingle is synthesised in the script. Shart Berkshire's presenters, Kev and Tash, play between existing songs from the game's library.

## Sound recordings

`www/sfx/berkshire.ogg` holds 124 field-recording and foley cues (traffic, engines, horns, footsteps by surface, crowd, crashes). They are cut from CC0 and CC BY 3.0 recordings on OpenGameArt and Freesound. Each source, author and licence is listed in `www/sfx/CREDITS.txt`, which ships in the APK beside the bank; the CC BY items need that attribution kept. Cue offsets are in `src/soundCues.json`.

Nothing in the game is synthesised: every sound is a real recording.

`www/sfx/world.ogg` holds the rest of the world's sound, built by `tools/audio/build_sfx.py` from 47 Freesound recordings (45 CC0, two CC BY):
- tyre squeal, screech and skids, road roar, gravel under the tyres and metal scrape for the player's car;
- the car itself: a real ignition, switching off, the Peugeot 308's doors, a handbrake ratchet, and a horn whose recorded note sustains for as long as it is held;
- rain (open air, and drumming on a car roof), wind, wind in leaves and a distant-traffic bed;
- a British police car siren, and UK pelican-crossing bleeps recorded in Hereford;
- the impacts of knocked-down street furniture: struck lamp posts, a pillar box, bins, timber poles, fences, trees, hedges, garden walls and glass.

The build excerpts each recording, levels it and turns loops seamless with an equal-power crossfade. The cue offsets are in `src/worldCues.json`.

`www/sfx/inline4.ogg` is the four-cylinder engine used by every car that is not a V8. `tools/vehicles/engine_bank_i4.py` builds it from Nox_Sound's CC0 recordings of a Peugeot 308: its idle is rebuilt as seamless loops at 800–7,200 rpm, with a real throttle blip on top.

Every recording is credited in `www/sfx/CREDITS.txt`.

`www/sfx/rangerover.ogg` is the Range Rover's V8, built by `tools/vehicles/engine_bank.py` from two CC0 recordings on Freesound:
- "Crown Victoria Startup and idle" by Therancher01 (Ford 4.6 V8, https://freesound.org/s/610774/). The start-up is used as recorded, and its idle is rebuilt as seamless loops at 800–5,600 rpm.
- "S63 AMG V8 Engine Revs" by marcelweiss (https://freesound.org/s/505321/), for the throttle blip.

No official Land Rover audio is used: none is available under a licence the game could use. Both recordings are credited in `www/sfx/CREDITS.txt`.

`www/sfx/drone.ogg` is the Kestrel drone's motors, built by `tools/audio/build_drone.py` from "UAS Drone Hover 01.wav" by DCPoke (CC0, https://freesound.org/s/387985/): a DJI Phantom 4 Pro hovering, recorded outdoors. A steady 9.4 s of the hover is high-passed, levelled and crossfaded into a seamless loop; the game re-pitches it by the drone's motor speeds. It is credited in `www/sfx/CREDITS.txt`.

`www/sfx/fishing.ogg` holds the fishing sounds, built by `tools/audio/build_fishing.py` from eleven CC0 recordings on Freesound: "Angel Fly Fish Reel Slow Wind_1.wav" by paulprit (https://freesound.org/s/507078/); "Fly Fishing Reel Running_5.wav" by paulprit (https://freesound.org/s/507099/); "Casting Fishing Rod for Game Fishing SFX" by el_boss (https://freesound.org/s/853287/); "Fishing Rod Cast - Swoosh" by mwchristian95 (https://freesound.org/s/725426/); "Fishing Lure Plop Water - Game SFX (2 or 2)" by el_boss (https://freesound.org/s/853279/); "Rock In Water Splash-Plop 1.aif" by jc144940 (https://freesound.org/s/178735/); "Fish Splashing Release 1.wav" by paulprit (https://freesound.org/s/507094/); "Fish Splashing Release 2.wav" by paulprit (https://freesound.org/s/507093/); "Fish Splashing Pond.wav" by kylecutsfilms (https://freesound.org/s/443380/); "big_cast_or_snap" by canberries4 (https://freesound.org/s/866245/); "Piezo Buzzer Alarm" by D31V228 (https://freesound.org/s/723998/). The reel being wound and line running off the clutch are seamless loops the game re-pitches; the bite alarm's bleep is a single tone cut from a real piezo buzzer (the sounder a carp alarm uses). Offsets are in `src/fishingCues.json`; every recording is credited in `www/sfx/CREDITS.txt`.

## Weapons (v0.32)

| Asset | Source | Licence |
|---|---|---|
| `www/weapons/*.glb`: combat knife, Glock 19, pistol 04, SMG 01, SMG 02, Mossberg 590A1, sawn-off shotgun, AKM, assault rifle 01, sniper rifle 02 | Quaternius, *Ultimate Guns Pack* (https://quaternius.com/packs/ultimateguns.html), taken from the owner's Silo repository (`ab19902020/silo-`), which carries them from Lost Signal | CC0 1.0 |
| `www/sfx/guns/*.mp3`: 9 mm, .308 and 20-gauge reports; magazine, bolt, slide and shell handling | Real recordings supplied by the repository owner to Lost Signal and Silo | The owner's own |

Details in `www/weapons/SOURCES.txt`. The pub games' ball and cue clicks are the footstep bank's heel-on-tile recordings pitched up, and the dart's thud is the world bank's wood impact; nothing is synthesised.

## Model simplification (v0.36, work in progress)

`www/characters/cal.glb` (and, until v0.47, `leon.glb`) and `www/vehicles/rangerover.glb` were simplified with gltfpack 1.2.0 (meshoptimizer, MIT, Arseny Kapoulkine) at 40% / 40% / 30% of their triangles, keeping every named node, material, texture and animation (`-si 0.4|0.3 -kn -km -ke -noq -af 0`): Cal 36,649 to 14,658 triangles, Leon 51,333 to 20,532, the Range Rover 486,415 to 145,960.

## Ideas taken from other projects (v0.33)

* **GTW — Go To Wherever** (github.com/galatolofederico/gtw, MIT, © 2026 Rolandjg - fableflight and Federico Galatolo): the night city of street lights seen from afar (`src/lampGlow.js` is our own code after that look). Its building facades and filmic AgX grading were compared with ours, which already have both.

## Surface textures (photographic, CC0)

Downloaded from Poly Haven (polyhaven.com) on 2026-11-23 by `tools/assets/fetch_textures.py`. All Poly Haven textures are **CC0 1.0** (public domain, no attribution required; credited here anyway). Each is reduced to 512 px: the albedo has its AO map multiplied in at 35%, and the second image packs the OpenGL normal map (RG) with roughness (B). The files are `www/assets/tex/<layer>_a.jpg` and `<layer>_n.jpg`, about 3.4 MB in total. Colours are re-tinted in the shaders per building, landcover class and weather.

| Poly Haven asset | Used as | Metres per repeat |
|---|---|---|
| `asphalt_02` | asphalt | 3.0 m |
| `concrete_pavement` | flags | 1.8 m |
| `herringbone_pavement` | blocks | 2.0 m |
| `concrete` | concrete | 4.0 m |
| `leafy_grass` | grass | 2.0 m |
| `red_brick_03` | brick_red | 1.0 m |
| `brick_wall_001` | brick_dark | 3.0 m |
| `brick_wall_02` | brick_buff | 2.0 m |
| `painted_plaster_wall` | render | 2.0 m |
| `pebble_embedded_concrete` | pebbledash | 2.6 m |
| `clay_roof_tiles` | roof_clay | 4.0 m |
| `roof_slates_02` | roof_slate | 3.0 m |
| `asphalt_04` | felt | 4.04 m |
| `corrugated_iron_02` | cladding | 2.7 m |
| `gravel_floor` | gravel | 2.25 m |
| `bark_brown_02` | bark | 1.0 m |
| `farm_soil` | soil | 2.0 m |
| `sandstone_blocks_08` | stone | 3.0 m |
| `plaster_grey_04` | concrete_wall | 1.5 m |
| `forest_leaves_02` | forest | 3.001 m |

The leaf-cluster texture for tree crowns is drawn procedurally on a canvas at start-up (`src/vegetation.js`).

## Software

| Component | Licence | Version | Use |
|---|---|---|---|
| three.js (WebGPURenderer, TSL, Earcut copy in `src/extras/lib/earcut.js`) | MIT | 0.186.1 | Rendering, node materials, polygon triangulation (worker) |
| esbuild | MIT | 0.25.10 | Bundling `www/app.js` and `www/worker.js` |
| pyosmium, pyproj, shapely, numpy, Pillow | BSD / MIT / BSD / BSD / HPND | 4.3.2 / 3.8.0 / 2.2.0 / 2.5.3 / current | Data pipeline only (not shipped) |
| Playwright + Chromium | Apache 2.0 / BSD | Pre-installed | Acceptance run and captures only (not shipped) |
| Android SDK build-tools 35.0.0, platform android-35 | Android SDK licence | 35 | Building the APK (not shipped beyond the platform runtime) |

## Generated in this project (original work)

* **Textures**: value-noise, FBM and Worley textures, cloud noise, window interiors (parallax rooms, shop shelving, curtains), road markings and the tree leaf clusters are procedural (`src/env.js`, `src/materials.js`, `src/vegetation.js`). Surface materials (brick, render, roof tiles, asphalt, paving, grass, bark and so on) use the CC0 photographs listed above.
* **Models**: people, vehicles (hatchback, saloon, estate, SUV, van, single- and double-deck bus, police estate in Battenburg-style livery), street lamps, signal heads, Belisha beacons, bus shelters, canopies, the Cemetery Junction gateway and Reading Town Hall are procedural geometry in `src/`.
* **Shop fascia text**: rendered at runtime from OSM `name` tags in plain type. These are factual street names and shop names, not logos. Brand marks are never reproduced.
* **Launcher icon**: drawn by `tools/android/icon.py`.
* **Pubs** (v0.29): pub names and places from OSM building names in the tiles (ODbL); the games, boards, tables, machines, menus and the regulars' names are original work drawn in code. The fruit machine's symbols are standard emoji drawn by the device's own font.
* **Takeaways and petrol stations** (v0.27): the places come from OSM names and shop signs already in the tiles (ODbL). Chain names are shown as factual names in plain type: no logos, trade dress or the chains' product names. Menus (`src/food.js`) are plain dish names at typical high-street prices, and the menu boards are drawn on canvases at runtime. Fuel stations are found from OSM forecourt canopies (`building=roof`) next to their fuel-station shops; pumps and canopies are generated geometry.
* **Interiors** (v0.26): floor plans, furniture and fittings are generated in code (`src/interiorPlan.js`, `src/interiorMesh.js`) from the OSM building footprints already in the tiles (ODbL). Their textures (plaster, wallpaper, wood boards, carpet, tiles, concrete, cladding, marble, ceiling tiles, book spines, shelf stock, bottles, pictures, stained glass) are drawn on canvases at runtime. The Oracle's shop names are made up (Fashion House, Bean & Leaf and so on), not its real tenants.
* **The drone, TechZone and the phone** (v0.43): the Kestrel T3 drone, its gimbal and thermal camera, the TechZone shops and their fittings, and the phone's look are original work drawn in code (`src/droneModel.js`, `src/thermal.js`, `src/interiorMesh.js`, `src/phone.js`). "Kestrel", "TechZone" and "Phone Point" are made-up names; the drone's flight figures are typical of a modern folding camera drone, not any maker's specification. TechZone units are real shop buildings from the OSM footprints already in the tiles (ODbL), picked by `tools/interiors/gadget.mjs`; their real occupants aren't named. The phone is an HONOR Magic7 Pro by name, in plain type, with a flagship's look drawn in code (punch-hole screen, squircle icons): no maker's logo, wallpaper, icons or software are used.
* **Fishing** (v0.45, `src/fishing.js`, `src/fishData.js`, `src/fishModels.js`, `www/world/fishing/`): the fish models, rods, reels, floats, lures, rod pod, nets and lily pads are original geometry and canvas textures drawn in code. Each lake's outline, depth, islands and pegs come from the world tiles (OSM water, ODbL; the EA LIDAR bed, OGL) by `tools/fishing/lakes.mjs`; the lily beds are placed by it in the shallow margins, not mapped. Which waters are fisheries, who runs them, their tickets and rules, and the species and best weights they hold follow the fishery listings on allaboutangling.net, read in November 2026: South Lake (https://allaboutangling.net/?p=21680), White Swan Lake (?p=21721), Black Swan Lake (?p=21732), Canberra Lake (?p=22515) and Orrell Lake (?p=22525), with Wokingham Borough Council's Dinton Pastures fishing page (https://www.wokinghamcountryside.co.uk/dinton-pastures-country-park/fishing). Which mapped lakes are Canberra and Orrell was worked out from their sizes and Charvil Country Park's position in OpenStreetMap (Nominatim). Ticket prices, typical weights and how keen each fish is on each bait, place and time of day are made up to play well; the weight-length curves are approximate (W = aL^b of the usual published form, rounded). White Swan's spawning closure (30 May to 30 June) is not modelled.
* **Far terrain** (v0.43, `www/world/far/`, built by `tools/world/far_colour.mjs` and `tools/world/far_terrain.py`): the land a drone sees from high up. Its colours are painted from the world tiles' own land cover, roads, roofs, water and trees (OSM, ODbL), with fields and woods filled in beyond them; its 64 m height grid is the lowest ground in each cell of the EA LIDAR Composite DTM above (OGL v3). No aerial imagery is used.
* **Railway stations and train paths** (`www/world/rail.json`, built by `tools/rail/build_rail.mjs`): track centre lines are the OSM `railway=rail` lines already in the tiles (ODbL). Station positions are the WGS84 coordinates on the English Wikipedia articles (Reading, Reading West, Earley, Winnersh Triangle, Winnersh, Wokingham, Bracknell, Martins Heron; fetched via the MediaWiki `prop=coordinates` API, Nov 2026), snapped to the nearest track (1–59 m). `manifest.stations` replaces them when the world data provides it. There is no timetable: trains run evenly spaced.
* **Karting and the extra cars** (v0.98, `src/karting.js`, `src/kartTracks.js`, `src/kartSites.js`, `src/kartModel.js`, `www/vehicles/kart.glb`, `www/vehicles/extras.*`): the kart is the project owner's supplied "CartoonKartG" model (an .obj and .fbx; no licence supplied with it, used as the project owner's asset), recoloured in code into twelve liveries. The Audi R8 is the owner's supplied low-poly .fbx (FBX 6.1, which Blender can't import, so `tools/vehicles/fbxbin2obj.py` converts it) with its texture set; the VW T1 camper ("t1") is the owner's supplied .obj. `tools/vehicles/bake-extras.sh` and `tools/vehicles/extras_blender.py` bake both into `www/vehicles/extras.*` (the R8's paint found where its red and blue textures differ; the T1 given a cream upper half). "APEX KARTING" and the four venue names are invented. The track layouts are original, after the general character of British indoor and outdoor venues as described by public sources (Team Sport's track guides and its Hull and flyover track announcements; Wikipedia's Buckmore Park article; Red Bull's round-up of UK city karting venues): multi-level indoor circuits that pass over themselves, and a club circuit on a hillside. No venue's layout, name or branding is copied. The halls, gantries, timing screens and furniture are procedural geometry; the hall reverb is a generated impulse response, and the karts' engines reuse the game's existing dirt-bike recording.
* **Signs and brand names** (v0.55): sign boards, lettering effects, pictograms and projecting-sign emblems are painted procedurally in `src/signs.js`. No font files are shipped: lettering uses the device's own fonts through CSS generic families (`serif`, `sans-serif`, `monospace`, `cursive`, with common system names such as Georgia, Arial and Roboto first). Chain names are replaced by original parody names (`src/brandParody.js`, `docs/BRAND-PARODY.md`); no logos, brand colours or lettering are reproduced.

* **Building visuals** (v0.52, `src/tileWorker.js` `addRoof` / `addShopDressing`, `src/materials.js`, `src/interiorMesh.js`): the roof overhangs, verges, dormers, course-by-course slate and tile patterns, window lintels, shopfront pilasters, consoles and cornices, awnings, pub signs and baskets, and the pub bar's panelling, optics and shelves are original procedural geometry and shader code. No new image, model or texture was added; the photographic roof layers (Poly Haven, CC0, above) are now only used as weathering grain under the procedural tiles. Tile sizes follow common UK products (natural slate about 500 x 300 mm laid to a 220 mm gauge, plain clay tiles 265 x 165 mm to a 100 mm gauge, concrete interlocking tiles about 420 x 330 mm to a 330 mm gauge); colours are set by eye.

## Wildlife (references for where and when animals are about)

The animals and their models are original work (procedural geometry in `src/wildlifeModels.js`); no images are used, and their calls wait for real recordings (the game plays recorded sound only). Which kinds live on the map, where and when they are about, and how shy they are (`src/wildlifeSpecies.js`) follow these published accounts, read in November 2026. No data was copied: they set the habitats, activity hours and relative abundances by hand.

| Reference | Used for |
|---|---|
| Berkshire Ornithological Club site guides (berksbirds.co.uk, Dinton Pastures and other gravel-pit sites); Dinton Pastures Country Park overviews | Waterfowl of the gravel-pit lakes: mallard, coot, moorhen, great crested grebe, tufted duck, mute swan, Canada, greylag and Egyptian geese, gulls, grey heron |
| Berks, Bucks & Oxon Wildlife Trust (bbowt.org.uk) wildlife explorer (birds, birds of prey, mammals) and *Wild* magazine | Red kites (Berkshire stronghold since the 1990s reintroductions), buzzards and kestrels; the county's mammals |
| BTO BirdFacts (ring-necked parakeet); Natural History Museum on UK parakeets; GB Non-native Species Secretariat; local reports from Reading, Woodley and Calcot (getreading.co.uk, localberkshire.co.uk) | Ring-necked parakeets in Reading and Woodley's parks and gardens |
| Hedgehog studies: Bristol urban hedgehog radio-tracking (reported by phys.org, 2010); garden survey results for Reading (getreading.co.uk); People's Trust for Endangered Species, *Living with mammals* | Hedgehogs in gardens, most active after midnight and wary of people and dogs |
| Camera-trap studies of urban mammals (Rowcliffe et al., UCL Discovery; PMC 8933609; *Diversity* 17:423, Sheffield Hallam); Natural History Museum, *The secret world of night creatures*; Sussex Wildlife Trust on urban wildlife | Foxes at dusk, through the night and at dawn, lying up by day; badgers shyer of people than foxes; muntjac and roe deer at the edge of town |
| Wokingham Borough Council countryside bulletins; Eton College nature notes; BTO paper on suburban birds | Garden and parkland birds of the area, and its deer |

## Signing

`builds/Green-County-0.35.0-dev.apk` (version code 37) is v0.34.0 with presets a phone can hold (shadow maps and scene lights on High only, blob shadows, 720p/120, 1080p/60, native/30), tiles added a few milliseconds per frame, and crosshair-true aiming, built and signed the same way. `builds/Green-County-0.34.0-dev.apk` (version code 36) is v0.33.0 with GTA-style streaming (shorter detail and stand-in distances with haze over the edge) and the hero cars' far stand-ins, built and signed the same way. `builds/Green-County-0.33.0-dev.apk` (version code 35) adds GTA-style targeting, shot reactions by hit location, the guns held properly on the move, Leon's standing idle, a holding Dev weather choice, the new 720p/1080p/1440p presets with the frame-cost cuts and the night street lights, and merges the emergency-response branch, built and signed the same way. `builds/Green-County-0.32.0-dev.apk` (version code 34) adds the weapons and fighting, robbable shops, the police and brake changes and the new darts and pool to v0.31.0, built and signed the same way. `builds/Green-County-0.31.0-dev.apk` (version code 33) is v0.30.0 with the indoor camera fixed (no views through ceilings, beams, walls or furniture), built and signed the same way. `builds/Green-County-0.30.0-dev.apk` (version code 32) was the streets-and-interiors pass (furnished homes, shop, office and warehouse fittings, the shopfronts, flats and road ironwork), built and signed the same way. `builds/Green-County-0.29.0-dev.apk` (version code 31) added the pubs and their games and the interiors' new look, built and signed the same way. `builds/Green-County-0.28.0-dev.apk` (version code 30) was v0.27.0 checked and polished (the brothers' bikes at the start, the stations' map markers), built and signed the same way. `builds/Green-County-0.27.0-dev.apk` (version code 29) added the takeaways, fuel and petrol stations, and merges Grok's first-person Range Rover and the motorcycles branch. It is built and signed the same way as v0.26.0, so it updates over v0.26.0 and v0.25.0 from this key (not over Grok's own v0.25.0, also code 27, which was signed with key d5f3f7bb…). `builds/Green-County-0.26.0-dev.apk` (version code 28) was v0.25.0 with the enterable buildings. `builds/Green-County-0.25.0-dev.apk` (version code 27) brought together the two v0.23.0 builds made side by side from v0.22.0 (the brothers' white Range Rover, then v0.24.0's roads and traffic; and the redrawn Road Atlas and minimap). It is signed (APK signature scheme v2) with the development key of v0.22.0 (SHA-256 `2e5c058127d712fe261a6074481d794115c08e73a50c4d56bbeda295ba650e2b`), built like v0.22.0 from v0.21.1's compiled manifest, resources and wrapper code with the current `www/` build as its assets, so it updates over v0.19.0, v0.21.0, v0.22.0 and the Road Atlas build of v0.23.0 (code 25 with that key). The key of the Range Rover build of v0.23.0 and of v0.24.0 (below) wasn't available to that container, so coming from those needs an uninstall. Earlier builds, as they were described: `builds/Green-County-0.24.0-dev.apk` (version code 26) is v0.23.0 with flatter carriageways, two-way roads kept to the left, bridge decks that no longer leave a second road in the valley, about half the NPC and parked vehicles, and mopeds and electric scooters. It uses the same development key as v0.23.0 (SHA-256 `d5f3f7bb1da00462ed404db1470ebc7bb528f3060d453ef507b0c181696e2513`), so it updates over v0.23.0. It does not install over v0.22.0 or v0.21.1: uninstall Green County first if you are still on those. `builds/Green-County-0.23.0-dev.apk` (version code 25) is the same game as v0.22.0 with the brothers' Range Rover rebuilt from the supplied exterior, dashboard and three seats (wheels roll, fronts steer, the steering wheel turns with the road wheels). It is signed with that same key. `builds/Green-County-0.22.0-dev.apk` (version code 24) is signed (APK signature scheme v2; the app needs Android 8+) with the **development key** of another build container (`CN=Green County Development`, SHA-256 `2e5c058127d712fe261a6074481d794115c08e73a50c4d56bbeda295ba650e2b`), the one that signed v0.19.0 and v0.21.0, so it installs over those. That container had no Android SDK, so v0.22.0 was built from v0.21.1's compiled manifest, resources and wrapper code with the current `www/` build as its assets. v0.6–v0.18, v0.20.0–v0.20.1 and v0.21.1 (code 23, built with the Android SDK by `tools/android/build.sh`) were signed with the original development key (SHA-256 `2e65a803dd6285bca94a1d76cb7ae7dd8ab4475b6d847c957a09bb8c4e2f7ff3`); going from any of those to v0.22.0 needs an uninstall. Rebuilt with the original key by `tools/android/build.sh`, the same source installs over them. The keys aren't committed (`*.keystore` is git-ignored). Android won't install a differently-signed update over the top: uninstall first. The previous v0.5 APK used another key, so v0.6 needs a fresh install too. Prototype saves held by the old file:// WebView origin are handed over by `migrate.html` only when that data is still on the device.
