# Builds

From v0.39.0 the APK is about 127 MB (121 MiB): the TV's episodes (South Park and All or Something, about 35 MiB,
`www/assets/home/`) are packed into it so they play offline. That is over GitHub's 100 MB limit for a file, so the
APK is no longer kept in this folder; it is handed over directly with each release.

To build it yourself from the previous signed APK (no Android SDK needed):

    npm run build
    python3 tools/android/repack.py previous.apk . unsigned.apk 0.68.0 76
    java --add-exports java.base/sun.security.x509=ALL-UNNAMED --add-exports java.base/sun.security.pkcs=ALL-UNNAMED \
         --add-exports java.base/sun.security.util=ALL-UNNAMED -cp tools/android:apksig-2.3.0.jar \
         Sign keystore password alias unsigned.apk Green-County-0.68.0-dev.apk

(`Sign.java` is in `tools/android`; compile it with apksig 2.3.0 on the classpath. The development key keeps
updates installing over v0.22 and later.)

## v0.89 onwards: no Android SDK, no apksig

`tools/android/sign_v2.py` signs with APK Signature Scheme v2 in pure Python (the `cryptography` package), enough for
the app's minSdk 26:

    npm run build
    python3 tools/android/repack.py previous.apk . unsigned.apk 0.89.0 96
    python3 tools/android/sign_v2.py --newkey key.pem cert.pem        # once only: keep these two files safe
    python3 tools/android/sign_v2.py key.pem cert.pem unsigned.apk Green-County-0.89.0-dev.apk

v0.89.0 is signed with a new development key (the original keystore wasn't available), so it can't install over
earlier builds: uninstall the old app first. Later builds signed with the same `key.pem` / `cert.pem` install over it.
Never commit the key.
