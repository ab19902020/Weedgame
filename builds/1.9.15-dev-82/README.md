# Run the County 1.9.15 dev-82

In the character creator, choose a portrait, tap **Find my face**, then check the crop. Tap **Next face** for a group shot. Drag to reframe, straighten, mirror or zoom before creating the head. The local fitter combines five landmark estimates, giving less weight to uncertain points and outliers. A well-lit frontal portrait with hairline and chin visible works best. One picture cannot determine the exact profile or hidden hair.

Use **Sculpt** to fine-tune the face. Check the profile and three-quarter view and tap a number to reset it. **Hair** adds five loc styles, two twists, jumbo box braids and six loose or short styles. Select a loc cut to adjust sections, width, twist and tips. **Beard** allows regional length, density and greying.

## Build and check

The playable web files include the editable creator under `game/www/maker/`. Retain that directory and its offline pack when regenerating the game. The checked-in app already has the version bump. Only when upgrading a fresh dev-81 bundle, run `python builds/1.9.15-dev-82/build54.py --from81 game/www` once after applying the creator changes.

From the repository root with Node 22 and Python 3, run

```sh
node builds/1.9.15-dev-82/test.mjs
node builds/1.9.14-dev-81/test.cjs game/www/app.js game/www/world/manifest.json
python builds/1.9.15-dev-82/package82.py /path/to/Run-the-County-1.8.74-dev-41.apk unsigned.apk
zipalign -c -p 4 unsigned.apk
apksigner sign --ks /path/to/your.keystore --out dev82.apk unsigned.apk
apksigner verify --verbose dev82.apk
```

Use a clean checkout. The packaging script uses the old APK for Android shell resources and supplementary native code, the dev-72 shell for the first two DEX files and the complete current web tree for gameplay. The preview package `uk.greencounty.sports0082` has its own save storage. Keep keys outside Git. Test touch, gamepad, photo import, head export and reload on Android before release.
