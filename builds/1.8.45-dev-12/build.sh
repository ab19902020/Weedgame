set -eu
python patch.py
node --check updated.mjs
node test.cjs
node commentary.cjs
node ride.cjs
zipalign -f -p 4 unsigned.apk aligned.apk
f=Run-the-County-1.8.45-dev-12.apk
apksigner sign --ks .key --ks-pass env:RTC_PASS --v4-signing-enabled false --out "$f" aligned.apk
zipalign -c -p 4 "$f"
apksigner verify --verbose --print-certs "$f" |grep -E 'v2 scheme|v3 scheme|certificate SHA-256'
aapt dump badging "$f" |head -1
sha256sum "$f"
