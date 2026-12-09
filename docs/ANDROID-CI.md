# Building the APK on GitHub

One workflow builds the Android APK: `.github/workflows/build-android.yml` ("Build Run the County APK").

* **When it runs.** It runs on every push to `main` (pushes that only touch docs or art are skipped). You can also start it by hand from Actions → Build Run the County APK → Run workflow, on any branch. In that form you can enter a versionCode; leave it blank to use the one in `package.json`.
* **Where the APK goes.** Each build is published as a pre-release on the Releases page, tagged `apk-<branch>` (for example `apk-main`). Every build replaces that branch's previous one. Release assets don't count towards the Actions storage quota. The quota is full, so a ~400 MB `upload-artifact` fails ("Artifact storage quota has been hit"); that is why the APK no longer goes up as an artifact.
* **Signing.** The release notes say which key signed the APK and give its certificate SHA-256. The workflow uses the first of these that is set:
  1. Repository secrets `GREEN_COUNTY_V2_KEY_PEM` and `GREEN_COUNTY_V2_CERT_PEM`. These hold the PEM key and certificate that every APK sent so far was signed with (certificate SHA-256 `1db9ff51…6b166a321`). With them, a CI build installs over the app already on the phone.
  2. Repository secrets `GREEN_COUNTY_KEYSTORE_BASE64` and `GREEN_COUNTY_KEYSTORE_PASSWORD`: a Java keystore, alias `gcdev`.
  3. If neither pair is set, a throwaway key is used. That APK installs only after the old app is uninstalled, and the run shows a warning.
* **Version code.** `package.json` → `versionCode` is the single place to bump it. `VERSION_CODE=… npm run apk` still overrides it.
* **The same build locally:**

  ```
  ANDROID_HOME=/opt/android-sdk ULTRA=1 V2_KEY=~/.android/greencounty-v2-key.pem V2_CERT=~/.android/greencounty-v2-cert.pem npm run apk
  ```

  This writes `builds/Run-the-County-<version>-dev.apk`.

The old `build-android-070.yml` to `build-android-086.yml` workflows are gone. They ran on every push to `main` and all failed at `android-actions/setup-android@v3`: on today's runners its sdkmanager stops with "Failed to find package 'tools'". The current workflow uses the runner's own SDK instead.
