# Supplied assets

Everything the project owner has sent for the game, kept as it came (the upload's id prefix taken off the name).
What is in the game and how it got there is in `docs/SOURCES.md`; licences did not come with these files, and they
are used as the owner's assets.

## cars/

| File | What it is | In the game |
|---|---|---|
| `ferrarif40.fbx` | Ferrari F40 | v0.65: `f40` (tools/vehicles/bake-new-cars.sh) |
| `ferrari.fbx` | Ferrari supercar, doors and bonnet modelled open, no materials | no: its doors and bonnet would have to be re-hung shut; the F40 is the game's Ferrari |
| `LowPolyCarFBX.zip` | "Lambo Car", a Lamborghini-style supercar (dense, in centimetres) | v0.65: `lambo` |
| `Jeep_Renegade_2016_fbx.zip` | Jeep Renegade 2016 with its texture (ASCII FBX) | v0.65: `renegade` |
| `Maserati_GT_FBX.zip` | Maserati GranTurismo (half a car, mirrored on import) | v0.48 `maseratigt`; retired from traffic, races and the garage in v0.65 (a rough source), kept for saved games |
| `porsche_blend.rar`, `AudiTTRSgame-readyfbx.rar`, `JaguarXKRGT2.rar`, `mercedes-benz_g-class_free_download.glb`, `MercedesGClass_Textures.zip` | Porsche 911, Audi TT RS, Jaguar XKR GT2, Mercedes G-Class | v0.48 sports cars |
| `range_rover_3d_model.glb` | the brothers' Range Rover | `www/vehicles/rangerover.glb` |
| `Nissan_GT-R_maya7.zip`, `nissan_gtr_max8.zip`, `car1.max` | Nissan GT-R, a car | no: Maya and 3ds Max scenes only |
| `Audi_R8_Textures.zip` | Audi R8 textures | no: textures without the model |
| `MotorcycleKawasakiNinjaN211115.obj`, `Bike.fbx` | Kawasaki Ninja, a bicycle | no: the two-wheelers are drawn with their riders |

## characters/

| File | What it is | In the game |
|---|---|---|
| `man_in_jacket_3d_model.glb`, `man_in_tracksuit_3d_model1.glb` | Cal and Leon (Tripo) | Cal: `www/characters/cal.glb` |
| `Base_Man_Rig_4.1_ver01.fbx`, `Base_Man_Rig_3.3_ver01.blend`, `Base_Man_Rig_4.2_ver01.blend` | a plain rigged base man (about 1,000 vertices) | no: the game's people are more detailed |
| `D3D-LoPolyPeopleVol1-Sample-*.zip` | a low-poly person (Maya, 3ds Max/V-Ray and Atlo scenes) | no: no format outside those programs |
| `Demon.fbx` | a monster creature | no: nothing in a Berkshire town for it |
| `rat.rar` | a rat (a static 212-vertex mesh) | no: the game's rats (wildlife) are animated and already more detailed |

## furniture/

`CouchSet01.blend/.fbx` (three-seat and two-seat sofas, an armchair), `FreePack_CozyLivingRoom.blend/.fbx` (coffee
table, floor lamp, plants, cabinet and more), `black_leather_chair.fbx` (an armchair): v0.65, in the homes
(`www/interiors/furniture.json`, tools/interiors/furniture_blender.py): the sofas and armchair in each room's
upholstery colour, the leather chair in one home in three, the Cozy coffee table, floor lamp and plant.

## props/

`Trashbin.fbx` (a wheelie bin): v0.65, every wheelie bin in the streets (`src/binMesh.js`, about 100 triangles,
tools/interiors/bin_blender.py). `Campfire_FBX.zip` (a campfire, with an animated version): not yet (nowhere in the
map has a fire). `Basketball_Post.max.zip`: 3ds Max only, not used.

## audio/

`free-racing-sounds-audio.zip`, `free-vehicles-sounds-audio.zip` (moneywithjj on itch.io; royalty-free, may be
committed to a project's repository; their notes say they were made with ElevenLabs Sound Effects): v0.66, in
`www/sfx/pack/*.ogg` (mono Vorbis): ignition, a failed start, stall, quick rev, handbrake, tyre screech, heavy
collision, wet road and gravel loops, petrol station ambience, trackside crowd, wrong way, position lost, a door, a
horn. Not used: the garage roller door.

## weed/

Meshy AI models (textured GLB, three embedded JPEG maps each, no animation, no rig). Both were far too dense for the
phone as they came: `tools/props/meshy_game.py prop` decimated them and shrank their textures into `www/props/weed/` (v1.6.6).

| File | What it is | In the game |
|---|---|---|
| `Meshy_AI_marihuana_celá_rostlina_i_s_květy_výška_20260829_texture.glb` | a whole cannabis plant in flower (about 1.9 m tall as exported, 1.9 million triangles, 92 MB) | `www/props/weed/plant.glb` (1.5 m, 3,200 triangles, 0.3 MB): the plants in the grow houses (`src/growHouses.js`) |
| `Meshy_AI_Sealed_Harvest_20261116_texture.glb` | "Sealed Harvest", a sealed package of product (about 1.9 × 0.6 × 1.5 units as exported, 683,000 triangles, 43 MB) | `www/props/weed/bag.glb` (0.7 m, 1,500 triangles, 0.1 MB): the bags you cut and carry to sell |
