# Run the County 1.9.18 dev-85

Pedestrians anticipate passing conflicts and sometimes exchange staggered nods. Conversations add listening poses and emphasis. Drivers look into turns, civilian traffic brakes for crossing pedestrians, and people brace for close calls. Nearby officers spread out on visible approaches. Outbreak survivors factor crowds into existing exit scoring, and infected have individual upper body sway.

Perception uses 8 m spatial cells, a 96 m pedestrian radius and a 0.16 s sampling interval. Short-lived state lives in weak maps. No save schema or network protocol changes. Emergency pursuit and race traffic retain priority.

## Build

Run bash game/build.sh from the repository root. For an existing clean dev-84 web bundle, run python3 builds/1.9.18-dev-85/build54.py --from84 game/www instead, once. The script checks each patch site.

Run node builds/1.9.18-dev-85/test.cjs game/www/app.js. Run the dev-84, dev-83 and dev-81 test.cjs files with game/www/app.js and game/www/world/manifest.json as arguments for regression checks.

Run python3 builds/1.9.18-dev-85/package85.py path/to/dev84.apk unsigned.apk with the full original signed dev-84. Check alignment, sign locally and verify. Version code 10925, separate package uk.greencounty.sports0085. No signing material in source control.

## Device checks still needed

Try a busy junction, a bridge over traffic, a group conversation, a foot pursuit and a crowded outbreak. Check frame pacing and heat on the target handset. Special modes with separate character systems such as football use their own logic.
