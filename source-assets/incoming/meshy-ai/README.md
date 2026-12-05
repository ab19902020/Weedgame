# Meshy AI models (waiting to go into the game)

Raw GLB exports from Meshy AI, kept exactly as they came (the upload's id prefix taken off the name). None of them is
in the game yet. Every one is far too dense for a phone, and each is scaled so its longest side is about 1.9 units, so
every one needs scaling to real size and decimating (plus its textures shrinking) before it can be baked in, the same
way the F40 and the Lambo were (`tools/vehicles/bake-new-cars.sh`).

Two files are over GitHub's 100 MB limit, so they are stored as byte-exact parts (`*.glb.part00`, `*.glb.part01`):
`Meshy_AI_Police_20261127_texture.glb` and `Meshy_AI_Radical_Ride_20260819_texture.glb`. Join them with
`./join-parts.sh`, which rebuilds each `.glb` and checks it against the SHA-256 in `SHA256SUMS`. The rebuilt `.glb`
files are ignored by git (`.gitignore`), so they will not be committed by accident.

"What it is" comes from the file name only. Nobody has opened these in a viewer yet, so check each one before using it.

| File | What it is | Size | Vertices |
|---|---|---|---|
| `Meshy_AI_Orange_McLaren_Supercar.glb` | orange McLaren-style supercar | 47 MB | 733,633 |
| `Meshy_AI_Azure_Odyssey_20261130_texture.glb` | name doesn't say; long and low, so probably a vehicle | 80 MB | 1,043,305 |
| `Meshy_AI_Radical_Ride_20260819_texture.glb` | name doesn't say; long and low, so probably a vehicle (in parts) | 141 MB | 1,676,415 |
| `Meshy_AI_Midnight_Glide_20261130_texture.glb` | name doesn't say; long and low, so probably a vehicle | 50 MB | 286,702 |
| `Meshy_AI_Leonida_Nexus_20260720_texture.glb` | name doesn't say; long and low, so probably a vehicle | 18 MB | 196,262 |
| `Meshy_AI_Modern_Box_Ambulance_20261120_image-to-3d-texture.glb` | box ambulance | 44 MB | 411,105 |
| `Meshy_AI_Police_20261127_texture.glb` | police vehicle (in parts) | 167 MB | 2,605,392 |
| `Meshy_AI_Police_Van_On_Patrol_20261118_texture.glb` | police van | 61 MB | 746,021 |
| `Meshy_AI_Police_Patrol_at_the_Construction_Site_20260920_texture.glb` | police vehicle at a construction site (may include scenery) | 65 MB | 1,019,160 |
| `Meshy_AI_Yellow_Rescue_Helicopter_20261109_texture.glb` | yellow rescue helicopter | 8 MB | 40,196 |
| `Meshy_AI_Stealth_Fighter_Jet_20261130_image-to-3d-texture.glb` | stealth fighter jet | 41 MB | 417,239 |
| `Meshy_AI_Cartoon_Plane_Closed_Cabin_20261120_image-to-3d-texture.glb` | cartoon plane with a closed cabin | 28 MB | 86,779 |
| `Meshy_AI_Rainbow_Container_Ship_20260730_texture.glb` | container ship | 36 MB | 91,059 |
| `Meshy_AI_Rusty_Red_Shipping_Container_20261127_texture.glb` | rusty red shipping container | 93 MB | 1,238,897 |
| `Meshy_AI_Rustic_Yellow_Container_20260206_texture.glb` | yellow shipping container | 24 MB | 325,158 |
| `Meshy_AI_ShipContainer_20260915_texture.glb` | shipping container | 8 MB | 10,112 |
| `Meshy_AI_Harbor_Office_Hideout_20261115_texture.glb` | harbour office building | 50 MB | 565,617 |

Licence: Meshy AI terms depend on the account's plan; check them before shipping anything built from these.
