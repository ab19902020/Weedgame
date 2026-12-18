# Run the County 1.8.64 dev-31

The signed Android build uses version code 10871 and the same certificate and package as 1.8.63. SHA-256 is e11e582b62a2917f0cfe3e7e71338782d2533598fa7ed30262b8c53e6aaf1e3c.

## Restore the installer

Run `python3 restore.py /path/to/Run-the-County-1.8.63-dev-30.apk` from a directory without an existing output APK. The script validates the original build, copies unchanged data and applies signed64.dat using layout64.json. It verifies the final APK. This recipe needs the original dev-30 APK (SHA-256 965e49b33384972dde320daf3bfa5a2502ce99119214332ed5c5257a10667689). The full installer is also saved separately in the owner's ChatGPT Library.

## Development

This directory contains the exact app.js and worker.js bundles, plus editable changes relative to dev-30. Keep the dev-30 APK here. Run `python3 prep64.py`, `python3 patch64.py`, `python3 stage59.py`, then `node test64.cjs`. Use Node 24 or compatible. The Android package uses the assets and wrapper from dev-30. With Android build tools on PATH, a private local .key and RTC_PASS in the environment, bash build64 generates a signed APK and checks integrity. Use a disposable copy of the signing file as the script deletes .key on exit. No private signing file is included. To regenerate the recovery data from a new signed build use python3 make64.py.

## Changes

- Move the driver towards the windscreen with wheel and roof clearance limits. Apply damped vertical travel, pitch and roll to the body after wheel grounding. Keep jumps separate.
- Aim headlights along the road grade. Blend the lamp footprints and suppress the player's visible cone geometry.
- Sweep the car footprint in both directions. Limit ordinary pedestrian sliding. Fast Outbreak hits split infected at 14 m/s and can detach a leg at 22 m/s. Lethal explosions also split them. Reuse 72 fragment slots. Add asymmetric gaits, clothing colours, hit reactions and crawling.
- Open Phone → Radio to link playback. The On foot control unlinks it. Gain ramps down to 0.89 of the slider on foot and back up in vehicles.
- Keep officer rig eligibility during hit reactions and use a navy fallback instead of a yellow high-visibility replacement.
- Bank jobs offer £2,250 for the teller and safe together and £2,000 for avoiding damage after the first pickup. The HUD shows chain time and optional goals. Eligible shops and jewellers chain across different sites. Clear the wanted level and move 135 m away within 115 seconds to collect the shop bonus.

## Verification

See run64.log for simulated checks and build64.log for Android signature and package checks. Seven earlier regression suites passed. Recovery was compared byte for byte against the full signed APK. Android gameplay, GPU output, frame rates and thermal performance have not been measured on a physical device.
