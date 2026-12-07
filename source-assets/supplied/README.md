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

Meshy AI models (textured GLB, three embedded JPEG maps each, no animation, no rig). Both are far too dense for the
phone as they come and would need decimating and their textures shrinking before going in `www/`.

| File | What it is | In the game |
|---|---|---|
| `Meshy_AI_marihuana_celá_rostlina_i_s_květy_výška_20260829_texture.glb` | a whole cannabis plant in flower (about 1.9 m tall as exported, 1.9 million triangles, 92 MB) | not yet |
| `Meshy_AI_Sealed_Harvest_20261116_texture.glb` | "Sealed Harvest", a sealed package of product (about 1.9 × 0.6 × 1.5 units as exported, 683,000 triangles, 43 MB) | not yet |

## meshy/

Meshy AI models (textured GLB, one mesh each, no rig or animation), kept as they came under their Meshy titles. None
is in the game yet: almost all are hundreds of thousands to millions of triangles and would need decimating before
going in `www/`. Three are over GitHub's 100 MB file limit, so they are stored compressed: unzip the two `.zip` files,
and open the `.xz` file with 7-Zip (Windows) or `xz -d` (Mac/Linux), to get the original `.glb` back unchanged.

| File | What it is (Meshy title) | Triangles |
|---|---|---|
| `Meshy_AI_Modern_Gas_Station_Model_20261111_image-to-3d-texture.glb` | a modern petrol station | 492,000 |
| `Meshy_AI_Midnight_EconoGas_20261114_texture.glb` | "Midnight EconoGas", a petrol station | 439,000 |
| `Meshy_AI_автозаправочная_станция_без_всяких_20260915_texture.glb` | a plain petrol station (Russian prompt: "petrol station without any extras") | 384,000 |
| `Meshy_AI_Evening_Platform_Arrival_20261114_texture.glb` | "Evening Platform Arrival" | 1,441,000 |
| `Meshy_AI_Goal_at_the_Sir_Bobby_Robson_Stand_20260712_generate.glb` | a goal in front of the Sir Bobby Robson Stand (untextured "generate" stage) | 840,000 |
| `Meshy_AI_custom_cbr600rr_model_20261107_image-to-3d-texture.glb` | a custom Honda CBR600RR | 1,974,000 |
| `Meshy_AI_Realistic_Superbike_20261204_texture.glb.zip` | a superbike (124 MB unzipped) | 3,342,000 |
| `Meshy_AI_Moto_Cross_20261127_texture.glb.xz` | a motocross bike (164 MB unpacked) | 4,299,000 |
| `Meshy_AI_Jet_Ski_20261204_texture.glb` | a jet ski | 1,948,000 |
| `Meshy_AI_sports_car_wheel_20261102_image-to-3d-texture.glb` | a sports car wheel | 3,059,000 |
| `Meshy_AI_создай_мне_изображение_колеса_для_20260422_texture.glb` | a wheel (Russian prompt: "make me an image of a wheel for…") | 1,670,000 |
| `Meshy_AI_Meshy_AI_Prompt_800_characters_High_20260721_texture.glb` | untitled ("Prompt 800 characters High") | 1,465,000 |
| `Meshy_AI_Create_me_an_image_of_a_ufo_20260515_texture.glb` | a UFO | 966,000 |
| `Meshy_AI_Skyward_Sentinels_20260826_texture.glb` | "Skyward Sentinels" | 1,972,000 |
| `Meshy_AI_White_Wings_Defender_20261006_texture_remesh_tri.glb` | "White Wings Defender" (Meshy remesh, game-ready density) | 10,400 |
| `Meshy_AI_King_George_V_Battleship_Infographic_20260918_generate.glb` | HMS King George V battleship (untextured "generate" stage) | 728,000 |
| `Meshy_AI_Guardian_on_the_Porch_20261002_texture.glb` | "Guardian on the Porch" | 101,000 |
| `Meshy_AI_ball_106_mesh_20260316_texture.glb` | a ball | 6,400 |
| `Meshy_AI_Starry_Blue_Soccer_Ball_20261201_texture.glb.zip` | a starry blue football (105 MB unzipped) | 2,730,000 |
