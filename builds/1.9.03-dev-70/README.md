# 1.9.03 dev-70

**The character maker opens in the Android app.** In 1.9.02 it always ended with "It did not load". The app's own program refused every address outside the app, so the maker's big files could never arrive, whatever the internet connection.

- The app now lets exactly one outside address through: this repository's public files. `shell/README.md` says what was changed and how the app answers a page.
- The files come as ten joined parts (`game/maker-files`): about 15 MB the first time the maker opens, about 40 MB more with the first photo or another ready-made person. Every part is checked, tried again up to five times when the line drops, and stays on the device. After that the maker works without internet.
- When something still does not arrive, the screen says which file and why, and **Use a file** takes the same files from the phone's storage (the ten parts joined into one file), without any internet.
- On the website nothing changes: there the files lie beside the page.

Photos never leave the device.

Tested with the finished APK opened in a browser by the rules of the Android program (`tests/apkshell.cjs`; the old APK fails there with exactly the screen from the phone): opening, opening again without internet, a photo, saving, playing as that person; without internet the message, a wrong file, the right file. Not tested: a real phone.

Installer: version code 10910. Players' saves are kept.

Folders: `src/` new parts of the game, `patches/` changes to older code (they run in the order of their names), `shell/` the two changed parts of the Android program, `tools/` scripts that made the models, textures and voices, `tests/` checks and photo scripts.

Signed APK: `Run-the-County-1.9.03-dev-70.apk`, 418,599,326 bytes, SHA-256 `ce7dab73953f9258a7e475a5badfdbd821c66c3f8ce45664ecec8f7eace701da`, signed with the original certificate. The APK itself is not in the repository.
