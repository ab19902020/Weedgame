# Run the County — orange supercar asset handoff

Status (v1.3.9): done another way. The owner supplied a Meshy model of the orange supercar, which is in the game as `orange_super` (dev menu "Orange supercar"), its source in `source-assets/supplied/cars/meshy-hq/orange_super.glb`; see docs/SOURCES.md. The brief below is kept for reference.

The owner-approved concept is a fictional mid-engine British-style supercar in metallic orange with a black roof, carbon-style aero, dark wheels, orange calipers, sculpted air intakes, slim LED lamps, rear spoiler and twin central exhausts. No real manufacturer marks. Temporary working name: Apex R (subject to owner approval).

## Source art
The accompanying `run_the_county_supercar_references.zip` is delivered separately in ChatGPT. It contains four 1448 × 1086 RGBA PNGs with transparent backgrounds: `front.png`, `rear.png`, `side.png`, `hero.png`. Extract to `assets/vehicle-references/apex-r/` (proposed source-only directory; keep out of runtime bundles). Front plate is temporary, rear plate is blank; use consistent fictional UK white front/yellow rear plates in the finished model. The views are concept art, not calibrated orthographic engineering drawings; reconcile any inconsistencies in the mesh.

## Implementation checklist
- Build a coherent textured 3D model from the supplied views, with original details and no manufacturer logos. Include right-hand-drive interior, separate steerable/rolling wheels, correct pivots, clean UVs and mobile-friendly LODs.
- Inspect `tools/vehicles/prepare-car.mjs`, `src/heroCars.js`, `src/carModel.js`, `src/vehicles.js`, `src/carLights.js` and the existing sports-car registrations before adding the asset. `src/heroCars.js` documents +Z forward, +Y up, +X car-left model conventions; game car frame is +X forward. Follow the applicable existing asset pipeline, not a guessed model transform.
- Calibrate headlamps, brake/tail lamps, indicators and reversing lamps against the final geometry; match the sports-class handling, sound, damage, collisions, camera and fuel systems. Ensure the new model appears in the developer vehicle list and can participate in racing.
- Test loading, spawn, wheel orientation, driving, lighting and Android frame pacing. Do not replace existing vehicles or claim implementation before the GLB and registrations are present.
