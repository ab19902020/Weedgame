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
| `canter.rar` | Mitsubishi Fuso Canter box truck (OBJ, no materials) | v0.95: the cab and chassis of the armoured cash truck `cashtruck` (tools/vehicles/bake-trucks.sh) |
| `Bentley_Mulsanne.fbx`, `Bentley_Mulsanne_Textures.zip` | Bentley Mulsanne and its textures (diffuse, body mask, roughness) | v0.95: `bentley` |
| `box_truck_fbx.zip` | a cutaway box truck (FBX, no textures) | not yet |
| `meshy-hq/orange_super.glb` (supplied as `Orange_McLaren_Supercar_Meshy_AI.glb`) | an orange McLaren-style supercar made with Meshy AI (one mesh, one PBR material, about 734k vertices, exported at about 1.9 m long) | v1.3.6: `orange_super`, the Orange supercar (tools/vehicles/bake-meshy-cars.sh: scaled to 4.55 m, wheels cut for the game's own, brought down to 60,000 and 6,000 triangles, its windows and pale tail lamps found, the tail lamps tinted red) |

## characters/

| File | What it is | In the game |
|---|---|---|
| `man_in_jacket_3d_model.glb`, `man_in_tracksuit_3d_model1.glb` | Cal and Leon (Tripo) | Cal: `www/characters/cal.glb`; v1.3.8: the tracksuit model's climb, jump down and flip on Cal's rig (`tools/characters/tripo_to_cal.py`) as `climb_up`, `jump_down`, `flip_front` |
| `Base_Man_Rig_4.1_ver01.fbx`, `Base_Man_Rig_3.3_ver01.blend`, `Base_Man_Rig_4.2_ver01.blend` | a plain rigged base man (about 1,000 vertices) | no: the game's people are more detailed |
| `D3D-LoPolyPeopleVol1-Sample-*.zip` | a low-poly person (Maya, 3ds Max/V-Ray and Atlo scenes) | no: no format outside those programs |
| `Demon.fbx` | a monster creature | no: nothing in a Berkshire town for it |
| `rat.rar` | a rat (a static 212-vertex mesh) | no: the game's rats (wildlife) are animated and already more detailed |
| `meshy-anims/crimson_wings_20261205_animate.glb` | The project owner's upload (5 Dec 2026): Cal made in their Meshy account with 20 library clips, Mixamo bone names | v1.3.8: `wall_run`, `drop_wall`, `climb_down`, `ladder_on`, `hurdle`, `hurdle_quick` on Cal and the police (tools/characters/tripo_to_cal.py, add-meshy-clip.mjs, fight_retarget.py ... chase) |
| `meshy-anims/ladder_climb.glb` | Meshy's animation library "Ladder Climb Loop" (action 438) on Cal's Meshy rig, bought v1.3.7 (3 credits) | v1.3.7: Cal's and the police's `ladder` clip (tools/characters/add-meshy-clip.mjs, then fight_retarget.py ... chase) |

## furniture/

`CouchSet01.blend/.fbx` (three-seat and two-seat sofas, an armchair), `FreePack_CozyLivingRoom.blend/.fbx` (coffee
table, floor lamp, plants, cabinet and more), `black_leather_chair.fbx` (an armchair): v0.65, in the homes
(`www/interiors/furniture.json`, tools/interiors/furniture_blender.py): the sofas and armchair in each room's
upholstery colour, the leather chair in one home in three, the Cozy coffee table, floor lamp and plant.

## props/

`Trashbin.fbx` (a wheelie bin): v0.65, every wheelie bin in the streets (`src/binMesh.js`, about 100 triangles,
tools/interiors/bin_blender.py). `Campfire_FBX.zip` (a campfire, with an animated version): not yet (nowhere in the
map has a fire). `Basketball_Post.max.zip`: 3ds Max only, not used.

Sent with v0.87 (not in the game yet):

| File | What it is | In the game |
|---|---|---|
| `londonpostbox2.fbx` | a London pillar box | not yet (the streets' pillar boxes are drawn by the tile worker) |
| `British-bus-stop_E0FDEC2B.FBX` | a British bus stop | not yet (bus stops use the supplied kit's shelters and flags) |
| `bin_v009_LP.fbx` | a low-poly bin | not yet |
| `3d-model.fbx.zip` | a 3ds Max scene with wooden blinds, blue mesh fencing and metal (a building / shopfront piece); its textures weren't included | not yet: needs its textures |
| `3d-model.fbx_1.zip` | a 3ds Max scene, not yet identified (no texture names in the file) | not yet |
| `3d-model.fbx_2.zip` | an aircraft with propeller blades and hub, airline livery (oneworld, Spanish flag); textures not included | not yet: needs its textures |
| `Fbx_2.rar` | a RAR of FBX files (not unpacked: no RAR tool in the build environment) | not yet |

## audio/

`free-racing-sounds-audio.zip`, `free-vehicles-sounds-audio.zip` (moneywithjj on itch.io; royalty-free, may be
committed to a project's repository; their notes say they were made with ElevenLabs Sound Effects): v0.66, in
`www/sfx/pack/*.ogg` (mono Vorbis): ignition, a failed start, stall, quick rev, handbrake, tyre screech, heavy
collision, wet road and gravel loops, petrol station ambience, trackside crowd, wrong way, position lost, a door, a
horn. Not used: the garage roller door.
