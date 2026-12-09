#!/usr/bin/env bash
# (v0.97) tools/android/build.sh without the Google SDK (dl.google.com unreachable): Ubuntu's aapt2, dx, zipalign and
# apksigner (apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23) and Robolectric's
# framework jars from Maven Central (org.robolectric:android-all 15 to compile against, 13 for aapt2 to link with:
# the Ubuntu aapt2 can't read 15's resource table), in ANDROID_ALL (default /opt/abt).
#   VERSION_CODE=107 bash tools/android/build-ubuntu.sh
set -euo pipefail
cd "$(dirname "$0")/../.."; A=${ANDROID_ALL:-/opt/abt}
BT=/usr/lib/android-sdk/build-tools/debian; JAR=$A/android-all-15.jar
VERSION=$(node -p "require('./package.json').version"); CODE=${VERSION_CODE:-109}
W=build/android; rm -rf $W; mkdir -p $W/classes $W/assets/www $W/res/mipmap-xxxhdpi $W/res/mipmap-xxhdpi $W/res/mipmap-xhdpi $W/res/mipmap-hdpi $W/res/mipmap-mdpi
node tools/build.mjs
python3 tools/android/icon.py $W/res
cp -r tools/android/res/xml $W/res/
# (v1.7.14) the map (www/world) isn't packed into the APK: the app downloads it on first launch (src/worldPack.js) from
# the game's website, where the Pages build publishes the same packs (tools/packWorld.mjs). WORLD_IN_APK=1 keeps it in.
for f in www/*; do [ "$f" = www/test ] || [ "$f" = www/packs ] || { [ "$f" = www/world ] && [ "${WORLD_IN_APK:-0}" != 1 ]; } || cp -r "$f" $W/assets/www/; done
if [ "${WORLD_IN_APK:-0}" != 1 ]; then
  node tools/packWorld.mjs www/world $W/packs $W/assets/www/world-pack.json
  node -e "const f='$W/assets/www/world-pack.json',m=JSON.parse(require('fs').readFileSync(f));m.base=(process.env.PACK_BASE||'https://ab19902020.github.io/Weedgame/').split(',');m.zipBytes=m.parts.reduce((a,p)=>a+p.size,0);require('fs').writeFileSync(f,JSON.stringify(m))"
  rm -rf $W/packs
fi
$BT/aapt2 compile --dir $W/res -o $W/res.zip
$BT/aapt2 link -o $W/base.apk -I $A/android-all-13.jar --manifest tools/android/AndroidManifest.xml $W/res.zip -A $W/assets \
  --min-sdk-version 26 --target-sdk-version 35 --version-code $CODE --version-name $VERSION -0 bin -0 png -0 mp4
javac -nowarn --release 8 -classpath $JAR -d $W/classes tools/android/src/uk/greencounty/game/Main.java
dalvik-exchange --dex --min-sdk-version=26 --output=$W/classes.dex $W/classes
(cd $W && zip -q base.apk classes.dex)
zipalign -p -f 4 $W/base.apk $W/aligned.apk
KEYSTORE=${KEYSTORE:-$HOME/.android/greencounty-dev.keystore}; KS_PASS=${KS_PASS:-greencounty-dev}
if [ ! -f "$KEYSTORE" ]; then mkdir -p "$(dirname "$KEYSTORE")"; keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias gcdev -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Green County Development, O=Green County, C=GB" >/dev/null; fi
mkdir -p builds
OUT=builds/Run-the-County-$VERSION-dev.apk
apksigner sign --ks "$KEYSTORE" --ks-pass pass:$KS_PASS --ks-key-alias gcdev --min-sdk-version 26 --out $OUT $W/aligned.apk
apksigner verify -v $OUT | head -6
ls -la $OUT
