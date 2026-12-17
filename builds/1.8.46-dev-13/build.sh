set -eu
python patch.py
node --input-type=module --check <app.js
python pack.py
zipalign -f -p 4 unsigned.apk aligned.apk
f=../Run-the-County-1.8.46-dev-13.apk
apksigner sign --ks .key --ks-pass env:RTC_PASS --v4-signing-enabled false --out "$f" aligned.apk
zipalign -c -p 4 "$f"
apksigner verify --verbose --print-certs "$f" | grep -E 'v2 scheme|v3 scheme|certificate SHA-256'
aapt dump badging "$f"|head -1
sha256sum "$f"
