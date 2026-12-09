# Meshy models (supplied by the project owner, 2026-12-09)

Raw Meshy AI exports from the owner's Meshy account. These are source assets, not game-ready: they are
heavy (up to 3 million triangles) and need decimating, texture shrinking and orienting before they go in `www/`.
Existing tooling: `tools/props/meshy_game.py`, `tools/props/meshy_prop_blender.py`,
`tools/props/meshy_orient_blender.py`, `tools/characters/meshy_npc_blender.py`.

| File | What it is | Triangles | Rig / animation | Status |
|---|---|---|---|---|
| `standing_skeleton_animate.glb` | Standing skeleton character (Meshy, 2026-06-12) | 11,106 | Rigged (Armature, `foot.L`...). Clips: `Running`, `Walking` | Not in game yet. Already light enough for NPC use |
| `urban_character_animated.glb` | Urban character, T-pose, rigged and animated (2026-12-09) | 9,458 | Rigged (`Bone_NNN`). 15 clips: Running, Walking, Boxing_Practice, Crouch_Walk_Left_with_Gun, Crouch_Walk_Right_with_Torch_inplace, Crouch_Walk_with_Torch, Fall_from_Bar, Hang_and_Push_with_Foot, High_Kick, Punch_Combo, Punch_Combo_4, Quad_Climb_Right, Spartan_Kick, Step_in_High_Kick, Sweeping_Kick | Not in game yet. Low-poly body; 44 MB is mostly textures, so shrink them |
| `urban_character_tpose_textured.glb` | Same urban character, high-detail textured mesh (2026-12-06) | 1,034,424 | None (static T-pose) | Source for the animated version above. Do not ship as is |
| `iced_out_diamond_watch.glb` | Iced-out diamond watch (2026-10-26) | 898,530 | None | Prop. Needs heavy decimation |
| `f1_car.glb` | F1 car (2026-07-26) | 675,294 | None | Needs decimating, wheels split off for the game's own wheel spin |
| `f1_race_car.glb.xz` | F1 race car (2026-09-09), 3,047,772 triangles | 3,047,772 | None | Stored xz-compressed: the raw GLB is 117 MB, over GitHub's 100 MB file limit. Unpack with `xz -dk f1_race_car.glb.xz` |

Notes for the agent:
* The two urban character files are the same character: the animated one is the low-poly rigged copy, the textured one is the detailed mesh.
* The skeleton and the animated urban character use different bone names from the street characters' rig. Retarget with the scripts in `tools/characters/` before using their clips on the pedestrians.
* Check each model for real brand logos or likenesses before it goes in the game (see `docs/BRAND-PARODY.md`).
