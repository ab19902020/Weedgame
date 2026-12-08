#!/usr/bin/env bash
# Builds and signs the Android development APK without Gradle (aapt2 + javac + d8 + apksigner).
# Needs: JDK 17+, Android SDK with platforms;android-35 and build-tools;35.0.0 (ANDROID_HOME).
# ULTRA=1: the highest build: a fresh install starts on the High graphics preset (the richest one) instead of Auto.
# Signing: KEYSTORE (default ~/.android/greencounty-dev.keystore, created if missing), KS_PASS.
# V2_KEY + V2_CERT (PEM files): sign with that key instead (tools/android/sign_v2.py), the key the installed builds use,
#   so a new APK installs over the old one.
# VERSION_CODE: defaults to "versionCode" in package.json (bump it with each release).
set -euo pipefail
cd "$(dirname "$0")/../.."
SDK=${ANDROID_HOME:-/opt/android-sdk}; BT=$SDK/build-tools/35.0.0; JAR=$SDK/platforms/android-35/android.jar
VERSION=$(node -p "require('./package.json').version"); CODE=${VERSION_CODE:-$(node -p "require('./package.json').versionCode || 6")}
W=build/android; rm -rf $W; mkdir -p $W/classes $W/assets/www $W/res/mipmap-xxxhdpi $W/res/mipmap-xxhdpi $W/res/mipmap-xhdpi $W/res/mipmap-hdpi $W/res/mipmap-mdpi
if [ "${ULTRA:-0}" = 1 ]; then GC_DEFAULT_QUALITY=high node tools/build.mjs; else node tools/build.mjs; fi
python3 tools/android/icon.py $W/res
cp -r tools/android/res/xml $W/res/
# everything in www but the browser test pages
for f in www/*; do [ "$f" = www/test ] || cp -r "$f" $W/assets/www/; done
$BT/aapt2 compile --dir $W/res -o $W/res.zip
$BT/aapt2 link -o $W/base.apk -I $JAR --manifest tools/android/AndroidManifest.xml $W/res.zip -A $W/assets \
  --min-sdk-version 26 --target-sdk-version 35 --version-code $CODE --version-name $VERSION -0 png -0 mp4
javac -nowarn --release 11 -classpath $JAR -d $W/classes tools/android/src/uk/greencounty/game/Main.java
$BT/d8 --release --min-api 26 --lib $JAR --output $W $(find $W/classes -name '*.class')
if command -v zip >/dev/null; then (cd $W && zip -q base.apk classes.dex); else python3 -c "import zipfile; z=zipfile.ZipFile('$W/base.apk','a'); z.write('$W/classes.dex','classes.dex'); z.close()"; fi
$BT/zipalign -p -f 4 $W/base.apk $W/aligned.apk
KEYSTORE=${KEYSTORE:-$HOME/.android/greencounty-dev.keystore}; KS_PASS=${KS_PASS:-greencounty-dev}
if [ ! -f "$KEYSTORE" ]; then mkdir -p "$(dirname "$KEYSTORE")"; keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias gcdev -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Green County Development, O=Green County, C=GB" >/dev/null; fi
mkdir -p builds
OUT=builds/Run-the-County-$VERSION-dev.apk
if [ -n "${V2_KEY:-}" ] && [ -n "${V2_CERT:-}" ]; then python3 tools/android/sign_v2.py "$V2_KEY" "$V2_CERT" $W/aligned.apk $OUT
else $BT/apksigner sign --ks "$KEYSTORE" --ks-pass pass:$KS_PASS --ks-key-alias gcdev --out $OUT $W/aligned.apk; fi
$BT/apksigner verify --print-certs $OUT | head -4
ls -la $OUT
