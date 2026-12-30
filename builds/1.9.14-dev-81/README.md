# Run the County 1.9.14 dev-81

This release includes the dev-80 County Championship and Water Tour. Both have 12 rounds. Quick Play also offers one-off races and pink slips. Only titles in the racing garage are wagered.

## Controls

| Mode | PlayStation controls |
|---|---|
| On foot and Outbreak | R2 punches or fires. R3 without aim kicks or stamps on a downed target. With an empty magazine, R2 can kick a nearby threat. L2 + R3 changes target with aim assist. Square jumps and Triangle interacts. |
| Movement | Default Cross runs and L3 crouches. With stick sprint, L3 runs and Cross crouches. |
| Skateboard | Hold Cross to push. Hold Circle to load, Square to ollie, Circle in air to flip, R2 to shove. Combine both in air with direction and Run for variations. Triangle steps off. |
| Water | R2 accelerates, L2 brakes, Cross boosts in races. Triangle interacts. |
| Championships | D-pad up and down move focus. Left and right change a selector. Cross accepts and Circle closes. |

Touch Kick and keyboard U also work on foot. Football and the other specialist modes keep their own control handlers.

## World

Quick Play adds Tidal Bowl and Foundry Steps at Sonning Bay. Civilians vary their gait, respond to each other and react to attacks. Some counter before fleeing in Outbreak. Airliner crashes can produce four fires and a larger emergency response.

Eight new fictional grounds use full-size pitches on the city islands. Use developer quick travel to visit five in London, two in Bristol and one in Liverpool. The existing Liverpool and Manchester venues remain. Reading gains seating and turf. Match entrances use the shared football mode. The new structures are adaptations to the map, not surveyed replicas.

## Build

Run game/build.sh from the root. The dev-80 builder supplies the base. patch.json records ordered source edits against that exact build. The gameplay files are inserted by update.py. Run node builds/1.9.14-dev-81/test.cjs game/www/app.js game/www/world/manifest.json to check the main simulation paths.

The signed Online preview in this folder embeds the tested JavaScript, CSS, worker and world manifest. It loads maps, models and audio from the game's Netlify site. It requires internet and has its own saves. It uses a small WebView host and lacks the offline shell's file chooser and cinema integration. This is a development build. Verify touch, controller input, visuals and performance on hardware.

For a full offline build use python3 package81.py donor.apk ../../game/www/app.js ../../game/www/hud.css unsigned.apk --parallel from this folder with an original dev-78 or dev-79 donor. Sign with a local development key and run apksigner verify and zipalign -c -p 4. Keep private keys outside Git.
