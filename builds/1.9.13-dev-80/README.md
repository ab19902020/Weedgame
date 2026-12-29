# Run the County 1.9.13 dev-80 | Sports preview

Based on main c01ee3e (1.9.12 dev-79). Drive dev-79 water and version scripts run on the dev-78 donor reproduced the exact dev-79 app.js and hud.css Git blobs. This branch supersedes the earlier standalone prototype. Its generated game/www/app.js is the same module embedded in the Sports test APK.

## Playing

Quick Play includes County Championship, Water Tour, Freight Yard, Twin Tide and Civic Plaza. Launch Sonning Bay to restore the original park. The new layouts share that venue, collision and session scoring. Hold Crouch on the ground to load a jump. In air, tap Crouch or Hit. Combine those actions for a varial, add Run for a tre flip, and steer left with Run and both actions for a laser flip. Use left or right with Crouch for a double kickflip or impossible. Counterbalance on rails and jump out.

County Championship uses 12 road rounds including open traffic and circuits. Enter on foot to choose a tour car or risk a title against Vee. Confirm a wager by tapping it twice. A lost title removes eligibility from the tour garage only. A free loan and first place can restore a starter title. Standalone events keep championship points unchanged. The normal street race cash pot is disabled for pink slips. Original spontaneous street challenges stay available. Generated events must finish loading and a venue must be available. The championship uses the first available venue in each round.

Water Tour includes 12 heats across the Thames, Sonning, Coral Bay, Palm Point and four offshore island courses. The fee starts at £200. A pink slip substitutes for the fee and risks a tour livery. The water table uses device storage. Road tables use separate keys by active brother. A race abandoned after entry counts as a loss. Existing free-roam save fields are unchanged.

People80 adds per-pedestrian pace, distance-based strides, easing through corners and yielding, movement through the upper body before leg IK, and conversational turns with delayed responses. Special combat, infected and vehicle poses keep their own animation paths.

## Build and verify

Run from repository root with Python 3 and Node.

```sh
game/build.sh
D=builds/1.9.13-dev-80
node "$D/check-game.cjs" game/www/app.js game/www/world/manifest.json
node "$D/test.cjs" builds/1.9.12-dev-79/scripts/patch_waterrace79.py
```

The command below produces an unsigned package from the original dev-79 APK. Omit --parallel only for the normal package with its original signer. Use Android build tools to align, sign and verify externally. Keep all signing files outside Git.

```sh
python3 "$D/package80.py" "$DEV79_APK" game/www/app.js game/www/hud.css /tmp/sports.apk --parallel
```

Tested by applying sports.py directly to verified dev-79, syntax checking, running the Node checks and comparing the packaged JS. All 11,447 payload entries verified. Preview package uk.greencounty.sports0080 uses separate storage and a separate test signature. No phone, real WebGL, full repository rebuild or network race test was run. On hardware check high-speed cornering, traffic, result persistence across restarts, street race routing, return positions, controls, foot contact, outfit clipping, NPC crowds and frame times. Test long sessions before merging. The extra Chromium test check.cjs requires Playwright and a local browser binary.
