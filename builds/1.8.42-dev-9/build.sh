#!/bin/bash
set -euo pipefail
rm -f dev9.mjs
node patch.mjs dev8.js dev9.mjs
python3 integrate.py
node --input-type=module --check <extracted/assets/www/app.js
for suite in test*.mjs verify-game.mjs; do node "$suite";done
python3 pack.py
zipalign -f -p 4 unsigned.apk aligned.apk
apk=../Run-the-County-1.8.42-dev-9.apk
apksigner sign --ks "${RTC_KEYSTORE:-dev-debug.keystore}" --ks-key-alias androiddebugkey --ks-pass env:RTC_PASS --v4-signing-enabled false --out "$apk" aligned.apk
zipalign -c -p 4 "$apk"
apksigner verify --verbose --print-certs "$apk"
aapt dump badging "$apk" |grep -E '^package:|launchable-activity'
sha256sum "$apk"
