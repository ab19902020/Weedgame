# Run the County 1.8.42 dev-9

Android version code 10849 · uk.greencounty.county1812 · 374,139,163 bytes

## Restore the signed APK

Use the unchanged 1.8.41 dev-1 APK (370,792,555 bytes, MD5 17f7233fd754fc9045846a208422bcd1). From this directory with Python 3 and zlib (tested with 1.4), run

    python3 restore.py /path/to/Run-the-County-1.8.41-dev-1.apk

Keep all three signed.delta files together. They contain the changes since dev-1, including the signature. The command writes one APK and checks SHA256SUMS. A signing key is unnecessary for recovery. The result was compared byte for byte with the signed build.

## Development

The bundled game in assets/www/app.js is the Android runtime for this release. The older modular web build has a separate release history. This build carries forward the dev-8 assets and patches the bundled JS. To iterate, recover the APK above into a clean copy of this directory and prepare the build inputs.

    cp /path/to/Run-the-County-1.8.41-dev-1.apk Run-the-County-1.8.41-dev.apk
    unzip -q Run-the-County-1.8.42-dev-9.apk 'assets/www/*' -d extracted
    npm install --no-save --no-package-lock three@0.186.1
    bash build.sh

Use Node 20+, Python 3, Java, zipalign, apksigner and aapt. Set RTC_KEYSTORE and RTC_PASS privately before running build.sh with the androiddebugkey alias. The script regenerates the bundle from dev8.js, runs the tests and writes the new build one directory up. Keep signing credentials out of Git. Five tests use extracted subsystem fixtures. verify-game.mjs exercises functions from the integrated bundle. Device testing remains necessary.

## Play

Hold L1 to aim from a car. Use the right stick to aim, R1 to shoot and Circle to reload. Mouse players hold right click and fire with left click. Driver weapons are restricted. Steering assistance responds to roads and traffic while aiming. Manual steering takes priority. Use L1 + R3 for the window and L1 + Square at a stop for the door.

Other changes include safer moving exits, cabin seating, breakable panes, bed access and house searches, full-body wardrobe illustrations, accessory fixes, airborne footstep suppression and boat wakes. There is no dedicated launcher passenger mode. Exited vehicles still park. Check steering, window traversal, outfits, heat and frame pacing on a real phone before promoting this development build.
