# Run the County 1.8.46 dev-13

Android version code 10853. Signed APK SHA-256 a0b98194886d7545aae2bf49eead1fc6c9772c160ed8d8f14a17d648bfbefdf7.

## Restore the installer

From this extracted directory, run `python3 restore.py /path/to/Run-the-County-1.8.45-dev-12.apk` with Python 3.9+. This uses signed.delta to recreate and verify one complete signed APK. The dev-12 input must be the original build, SHA-256 9518fbf507e3dfcafaca7e2cd2dcd9284653532f7f2e3506823f4db3e7681d81. Keep the input file unchanged. Restoration requires no signing key.

## Changes

- New RG66 M3 home and loading artwork. Save-aware Continue and New game layout under the logo.
- Grouped Display, Driving, Controls, Audio and Saves settings. High contrast selections and local Barlow Condensed and Bitter fonts.
- Pub drinks lists, takeaway ordering cards, deli, seafood and lounge branding. Updated phone, shop and activity panel styling.

## Developer build

This update targets the bundled Android game from dev-12, independent of the older root web project. Place dev-12 in the parent directory. Supply the signing keystore locally as .key, set RTC_PASS and run bash build.sh with Android build tools, JDK, Node and Python. Do not commit signing material. Rebuilt package timestamps can differ.

For isolated UI checks run python patch.py and then python check.py with Python Playwright and a Chromium executable at /tmp/rgchrome. The browser harness uses stub player and input data. Hardware controller behaviour, device frame rate and installation still require Android testing.
