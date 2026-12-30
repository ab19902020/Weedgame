# Run the County 1.9.19 dev-86

## Street characters

The street renderer reuses the existing creator atlas. Each compatible stock face gets a stable instance code for cheek width, chin length and nose depth. The 125 combinations share textures and geometry. Player-created heads get the neutral code. Hats, covered heads, uniforms and specialised roles retain their own rules.

Daytime crowds favour complete outfits. Twelve coordinated palettes cover tops, bottoms and footwear. Ordinary walkers use seven everyday clips with less extreme sway and a tighter link between cadence and distance. Wounds still cause limping.

For ordinary crowd knockouts the solver blends a seated collapse into a grounded resting pose, then a seated recovery and stand. Repeat blows while grounded preserve the pose clock. Vehicle ragdolls and specialist rigs retain separate animation systems.

A player punch or kick on a conscious street officer triggers a witnessed assault and enrols that officer in the wanted system. Recovery clears panic. Existing visibility, approach, stun and arrest rules apply. Foot pursuit separation reads the deployed officers. Returning beat officers rejoin pedestrian routing.

## Build and checks

From the repository root run bash game/build.sh. For a clean copy of dev-85, python3 builds/1.9.19-dev-86/build54.py --from85 game/www applies just this layer once.

Run node builds/1.9.19-dev-86/test.cjs game/www/app.js with the packaged characters directory present. This samples the actual animation data and joint hierarchy for 58 models and exercises the officer logic with a simulated clear path. Also run the dev-85, dev-84, dev-83 and dev-81 test.cjs scripts with game/www/app.js and game/www/world/manifest.json.

Run python3 builds/1.9.19-dev-86/package86.py path/to/dev85.apk unsigned.apk using the exact signed dev-85. Check alignment, sign locally and verify. The Android test package uk.greencounty.sports0086 uses version code 10926 and separate app storage. The save format is unchanged.

On Android, check busy pavements in daylight, close faces under different lighting, repeated hits on steps and slopes, and escaping an arrest after breaking line of sight. Check WebGPU frame pacing on the target handset.
