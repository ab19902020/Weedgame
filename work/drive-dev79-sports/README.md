# Run the County | Drive dev-79 sports work in progress

The target is the 1.9.12 dev-79 Android game. The older game in the repository is untouched. This directory contains a water racing patch and an independent skate simulation. Neither is a packaged release.

## Water Tour

Use the original dev-79 Agent Handoff scripts and the app.js extracted from assets/www in the matching APK. Keep the original. Run from this directory.

```sh
node test.cjs /path/to/scripts/patch_waterrace79.py
node skate-test.mjs
python3 patch.py /path/to/dev79/app.js /tmp/tour.mjs
node --check /tmp/tour.mjs
```

The first test extracts the actual WaterRace79 literal from the handoff using Python AST, supplies the menu and version markers and runs the patched race in Node with stubbed browser, boats, terrain and storage. For a real DOM run use CHROME=/path/to/chrome node check.cjs /path/to/scripts/patch_waterrace79.py with Playwright installed. Both tests simulate race movement. No release, Android or frame-rate validation is implied.

Quick Play → Water Tour. The four dev-79 courses give eight heats including reverse routes and a four-lap final. The calendar also looks for named waterfront POIs in London, Bristol, Manchester and Liverpool. Confirm IDs and deep water on the live map before enabling a release. Tests use synthetic city POIs. Verify the reverse Thames grid and every segment for grounding. Race paint is disposed on exit. Rivals anticipate corners, use boost on straights, avoid close boats and steer away from shallows. Final positions use the field at the end of the finish tick. Unfinished rivals are classified by current progress.

The season uses a separate device-local key county.water.tour.80, shared on this device. Existing cash uses the dev-79 save path. The fee starts at £200 and rises by £50 per heat. The optional title wager replaces cash entry and needs confirmation. Stakes are race-only hull titles with distinct tints. A pending race abandoned after GO is a DNF on returning to the tour. Check profile isolation, save failures, app restarts, modal input capture and controller navigation on hardware.

## Skating prototype

skate.mjs exports Rider, animate, buildPark, select and height. No dependency on an earlier game build. No host bindings yet. Call buildPark(THREE,layout) once for street, flow or plaza. The group is 52 by 18 metres at the local origin. Match the rider's parent transform to the park and stream the group only near its venue. Dispose shared materials once at unload. The analytic riding profile drives both vertices and wheel height. Rails can be caught on descent. Test rail side collisions and ramps before shipping.

Feed Rider.step(seconds,input) with push, brake, slide, pop, grind, manual and mod booleans, signed steer and trim, and flick from left/right/up/down/tap. Hold pop to charge then release with a flick. No flick gives an ollie. Use steer in air for body spins. Hold grind near a rail and counter lean. Use manual to carry a chain. A bail clears unbanked points.

animate(rider,rig,input) expects neutral pivot wrappers, a separate deck, pelvis, spine, root, two arm pivots and two leg chains with upper, lower, foot, upperLength and lowerLength in metres. Set rig.height to the neutral hip height. Leg pivots point down with local Z flexion. Map these to Calvin's real bone axes after inspecting dev-79. Keep the existing mounts, touch and controller actions, surf handling, session scoring and dismount cleanup. Verify planted feet with all outfits, switch stance and bail recovery. This module does not replace the existing game loop on its own.
