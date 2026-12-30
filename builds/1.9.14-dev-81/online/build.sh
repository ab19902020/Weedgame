#!/usr/bin/env bash
# Build an unsigned online preview. Set ANDROID_JAR and BUILD_TOOLS to local SDK paths.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
web="$here/../../../game/www"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
mkdir -p "$temp"/{assets/world,res/drawable,classes,dex}
cp "$web"/{app.js,index.html,hud.css,worker.js} "$temp/assets/"
cp "$web/world/manifest.json" "$temp/assets/world/"
cp "$web/icon192.png" "$temp/res/drawable/icon.png"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$temp/classes" "$here/Play.java"
"$BUILD_TOOLS/d8" --min-api 26 --lib "$ANDROID_JAR" --output "$temp/dex" "$temp"/classes/uk/greencounty/online0081/*.class
"$BUILD_TOOLS/aapt" package -f -M "$here/AndroidManifest.xml" -I "$ANDROID_JAR" -S "$temp/res" -A "$temp/assets" -F "$temp/raw.apk"
(cd "$temp/dex"; "$BUILD_TOOLS/aapt" add ../raw.apk classes.dex)
"$BUILD_TOOLS/zipalign" -p 4 "$temp/raw.apk" "$1"
