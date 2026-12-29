#!/usr/bin/env bash
# Reproducible end-to-end builder for Run the County 1.9.12 (dev-79)
# Starts from pristine dev-72 originals in /home/antigravity/work/dev72_work/orig/
# Applies all 16 patch scripts (dev-73 .. dev-79), syntax-checks all 6 JS modules,
# and (unless --patches-only is passed) repacks, zipaligns, signs, and verifies the APK.
set -euo pipefail

WORK="${WORK:-/home/antigravity/work/dev72_work}"
ORIG="$WORK/orig"
EX="$WORK/extracted/assets/www"
SCR="$WORK/scripts"
BASE_APK="${BASE_APK:-/home/antigravity/work/Run-the-County-1.9.05-dev-72.apk}"
OUT_APK="${OUT_APK:-/home/antigravity/work/Run-the-County-1.9.12-dev-79.apk}"
KEYSTORE="${KEYSTORE:-/home/antigravity/work/drive/dev-debug.keystore}"
BUILD_TOOLS="${BUILD_TOOLS:-/opt/android-sdk/build-tools/34.0.0}"

PATCHES_ONLY=0
if [[ "${1:-}" == "--patches-only" ]]; then
  PATCHES_ONLY=1
fi

echo "=== [1/3] Applying 16-script reproducible patch pipeline (dev-73 .. dev-79) ==="
python3 "$SCR/patch_npc73.py"         "$ORIG/app.js" "$EX/app.js"
python3 "$SCR/patch_perf73.py"        "$EX/app.js"   "$EX/app.js" "$ORIG/hud.css" "$EX/hud.css"
python3 "$SCR/patch_modes73.py"       "$EX/app.js"   "$EX/app.js"
python3 "$SCR/patch_char74.py"        "$EX/app.js"   "$EX/app.js" "$EX/hud.css"   "$EX/hud.css"
python3 "$SCR/patch_maker74.py"
python3 "$SCR/patch_map75_worker.py"  "$ORIG/worker.js" "$EX/worker.js"
python3 "$SCR/patch_map75_app.py"     "$EX/app.js"   "$EX/app.js"
python3 "$SCR/patch_hud75.py"         "$EX/app.js"   "$EX/app.js" "$EX/hud.css"   "$EX/hud.css"
python3 "$SCR/patch_bikes76.py"       "$EX/app.js"   "$EX/app.js"
python3 "$SCR/patch_driveby76.py"     "$EX/app.js"   "$EX/app.js"
python3 "$SCR/patch_audio77.py"       "$EX/app.js"   "$EX/app.js"
python3 "$SCR/patch_cal77.py"         "$EX/app.js"   "$EX/app.js"
python3 "$SCR/patch_names77.py"       "$EX/app.js"   "$EX/app.js" "$EX/hud.css"   "$EX/hud.css" \
                                      "$EX/maker/maker.js" "$EX/maker/maker.js" \
                                      "$EX/maker/maker.css" "$EX/maker/maker.css"
python3 "$SCR/patch_maker78.py"
python3 "$SCR/patch_waterrace79.py"   "$EX/app.js"   "$EX/app.js" "$EX/hud.css"   "$EX/hud.css"
python3 "$SCR/patch_v79.py"           "$EX/app.js"   "$EX/app.js"

echo "=== [2/3] Syntax-checking all 6 JS modules with Node ==="
for f in \
  "$EX/app.js" \
  "$EX/worker.js" \
  "$EX/maker/maker.js" \
  "$EX/maker/src/gamehead.js" \
  "$EX/maker/src/photo/texture.js" \
  "$EX/maker/src/materials/skin.js"
do
  node --input-type=module --check < "$f"
  echo "  OK: $(basename "$f") ($(wc -c < "$f") bytes)"
done

if [[ "$PATCHES_ONLY" -eq 1 ]]; then
  echo "=== --patches-only complete ==="
  exit 0
fi

echo "=== [3/3] Repacking, zipaligning, signing, and verifying $OUT_APK ==="
TMP_UNSIGNED="/tmp/dev79-unsigned.apk"
TMP_ALIGNED="/tmp/dev79-aligned.apk"
rm -f "$TMP_UNSIGNED" "$TMP_ALIGNED" "$OUT_APK"

python3 "$SCR/repack_dev78.py" "$BASE_APK" "$EX" "$TMP_UNSIGNED" 1.9.12 10919
"$BUILD_TOOLS/zipalign" -f -p 4 "$TMP_UNSIGNED" "$TMP_ALIGNED"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias androiddebugkey \
  --ks-pass pass:android \
  --key-pass pass:android \
  --v4-signing-enabled false \
  --out "$OUT_APK" \
  "$TMP_ALIGNED"
rm -f "$TMP_UNSIGNED" "$TMP_ALIGNED"

"$BUILD_TOOLS/zipalign" -c -p 4 "$OUT_APK"
"$BUILD_TOOLS/apksigner" verify --verbose --print-certs "$OUT_APK"
"$BUILD_TOOLS/aapt" dump badging "$OUT_APK" | head -n 5
echo "=== DONE: $OUT_APK ($(stat -c%s "$OUT_APK") bytes) ==="
