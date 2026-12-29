# Run the County `1.9.12` (`dev-79`) — Complete Agent Handoff Guide

This document contains everything another agent (or developer) needs to pick up directly from **`Run-the-County-1.9.12-dev-79.apk`** without losing a single feature, asset, voice pack, or save-compatibility guarantee.

---

## 1. Quick Start — Picking Up From `dev-79`

### Option A: Patch Directly on Top of `dev-79` (Fastest for `dev-80+`)
1. Download **`Run-the-County-1.9.12-dev-79.apk`** from Google Drive folder **`1sYEg9NWrNRvecgAinZurqZ6uED8RKqkW`** (`Updated game `).
2. Extract only the web assets you plan to edit (keeping the `dev-79` APK immutable as your base):
   ```bash
   unzip -q Run-the-County-1.9.12-dev-79.apk 'assets/www/*' -d work/extracted/
   ```
3. Make incremental, verifiable patch scripts targeting `work/extracted/assets/www/...`, syntax-check every modified JS module with `node --input-type=module --check`, verify in Headless Chrome WebGL2, and repack losslessly against `Run-the-County-1.9.12-dev-79.apk` (preserving all `11,447` entries + bumping `versionName` / `versionCode` in `AndroidManifest.xml` and `app.js`).
4. Sign with the **exact same `dev-debug.keystore`** (SHA-256 `f8af2119767ecdcdd7f8c0389fcbae7872707367b5a78c5bdb5284e7ef59e756`) so Android installs cleanly as an in-place upgrade over `dev-72`..`dev-79` without wiping player saves.

### Option B: Rebuild `dev-79` Losslessly From Pristine `dev-72`
If you have `Run-the-County-1.9.05-dev-72.apk`, the `dev-79` studio audio assets (`assets/www/audio/names77.{opus,json}` and `assets/www/sfx/works58.{ogg,json}`), and `dev-debug.keystore`:
```bash
# Extract pristine dev-72 originals into orig/ and working tree into extracted/
./scripts/build_dev79.sh
```
Pass `--patches-only` to run the full 16-script patch pipeline + Node syntax checks without repacking the APK.

---

## 2. Release & Signing Metadata

| Field | Value |
|---|---|
| **APK Filename** | `Run-the-County-1.9.12-dev-79.apk` (`423,527,557` bytes) |
| **Package Name** | `uk.greencounty.county1812` |
| **App Label** | `Run the County 1.9.12` |
| **versionName / versionCode** | `1.9.12` / `10919` |
| **Runtime Version Strings in `app.js`** | All 3 bumped together: `var bht="1.9.12"`, `version:"1.9.12"`, `AS="1.9.12"` (`GC.version`) |
| **Google Drive Folder** | `1sYEg9NWrNRvecgAinZurqZ6uED8RKqkW` (`Updated game `) |
| **Keystore** | `dev-debug.keystore` (stored in user's Drive — never commit private keys to Git) |
| **Keystore Alias / Pass** | `androiddebugkey` / `android` |
| **Signing Cert SHA-256** | `f8af2119767ecdcdd7f8c0389fcbae7872707367b5a78c5bdb5284e7ef59e756` (v2 + v3 enabled, `--v4-signing-enabled false`) |
| **APK Entry Count** | `11,447` non-`META-INF` entries (`11,445` from `dev-72` + `2` added voiced-name files; `0` removed; `11` modified) |

---

## 3. Complete 16-Script Patch Pipeline (`dev-73` → `dev-79`)

Every change from `dev-72` to `dev-79` is codified in deterministic, ordered Python patch scripts inside `scripts/`:

| # | Script | Build | What It Does |
|---|---|---|---|
| 1 | `patch_npc73.py` | `dev-73` | Fixes NPC arguing/fighting/talking facing (chest & head forward kinematics), melee engagement distance & tracking |
| 2 | `patch_perf73.py` | `dev-73` | Atmos LUT & ground query (`bk()`) speedups (3–23× faster), reduced allocations, zero fidelity loss |
| 3 | `patch_modes73.py` | `dev-73` | Frame-rate & draw-call optimizations across Racing, Zombies, mini-games, and open world |
| 4 | `patch_char74.py` | `dev-74` | Improved custom character start-screen pop-up, quick-switchers, and in-game rendering |
| 5 | `patch_maker74.py` | `dev-74` | Lighting presets & visual polish in `/maker/` (`gamehead.js`, `maker.js`, `maker.css`) |
| 6 | `patch_map75_worker.py` | `dev-75` | Full-map footpath/pavement kerb transitions, river/bridge alignments & barrier gap fixes in `worker.js` |
| 7 | `patch_map75_app.py` | `dev-75` | River/bridge/barrier NPC anti-trap navigation fixes in `app.js` |
| 8 | `patch_hud75.py` | `dev-75` | Compact, non-blocking top-edge Zombies & mini-game kill/points/alert HUD |
| 9 | `patch_bikes76.py` | `dev-76` | Upgraded Superbikes, off-road motorbikes, push bikes (higher top speed, sharper handling, smooth footpath riding) |
| 10 | `patch_driveby76.py` | `dev-76` | Fixed car drive-by aiming/animation + full 360° motorbike drive-by shooting |
| 11 | `patch_audio77.py` | `dev-77` | Full audio leveling, smart radio ducking during speech/alerts, horror zombie SFX tuning |
| 12 | `patch_cal77.py` | `dev-77` | Main character consistently named Calvin / Cal + context-accurate voiceover triggers (weather/rain, new areas, etc.) |
| 13 | `patch_names77.py` | `dev-77` | `NameVO77` engine + searchable custom name picker (1,565 UK/US/Nickname voices + 32 dynamic carrier phrases) |
| 14 | `patch_maker78.py` | `dev-78` | Non-scarred photo-to-face pipeline (`texture.js`, `skin.js`), GPU Photo Finish sliders, Pre-Upload Photo Studio, unlocked 3D `Jewels` tab (8 earrings), 7 Face Archetypes, Live Stage Expressions & Before/After Compare PIP |
| 15 | `patch_waterrace79.py` | `dev-79` | Upgraded Jet Ski / Speedboat / Leonida water physics + Hydro-Turbo Boost (`+42%` thrust) + `WaterRace79` (4 River Thames & Open Sea races, 3D floating buoy gates, cyan boost rings, 5 AI rivals, non-blocking HUD, real bankroll cash payouts & Quick Play integration) |
| 16 | `patch_v79.py` | `dev-79` | Tightened studio `s3-pro` voice splice crossfade (`0.035s`) + runtime version bump `1.9.11` → `1.9.12` |

---

## 4. Fish Audio `s3-pro` Studio Cast Voice Pipeline

> **IMPORTANT**: Never use `model: "s1"` or generic Siri-like `"UK daniel"` voices! Always use **`model: "s3-pro"`** with the game's real British cast voice IDs (from `tools/audio/fish_vo.py` in `ab19902020/Weedgame`) and `[square-bracket]` expression tags, encoded as **48 kHz 32 kbps `-application audio` Opus** (never VoIP mode).

### Cast Voice Reference IDs (`model: "s3-pro"`)
- **`DEZ`**: `2dce723ccdb24788a6b982cac31f0ff1` (Used for all 1,565 custom player names + 32 carrier phrases in `audio/names77.opus`)
- **`CAL` / `KEZ`**: `fa0e8bf1078d4e86bc86f18a2f32bb41`
- **`BRIAN`**: `12b9cf3b5adf4071a123c19cba476437`
- **`SMUDGE`**: `d33bd87d47a04c2eada3c5438047e32d`
- **`F1`**: `6d5bb0acab55498783ab00bacef0c700`
- **`ANCHOR`**: `8e56534cac26482d8ed5d5438ebb7b94`
- **`DJ`**: `ad23ebb32d354adb86ce1cdeac331292`
- **`POLICE`**: `3a0ee8957c9340b1bdeea180d72692a4`

### Audio Asset Regeneration Scripts
Require `FISH_AUDIO_API_KEY` in the environment (never hardcode or commit API keys):
- `scripts/gen_zombie_fish77.py` → builds `assets/www/sfx/works58.ogg` (`1.81 MB`, `240.7s`, 126 leveled cues, 19 horror & tannoy cues voiced on `s3-pro` with `BRIAN`, `SMUDGE`, `KEZ`, `F1`, `ANCHOR`) + `works58.json`.
- `scripts/gen_names_fish77.py` → builds `assets/www/audio/names77.opus` (`3.78 MB`, `905.4s`, 48 kHz 32 kbps studio Opus, `-17.5 dB` mean, 1,565 names + 32 expressive carrier phrases voiced on `s3-pro` with `DEZ`) + `names77.json`.

---

## 5. Key Architecture Notes & Invariants for Future Agents

1. **Modified / Added APK Files (`11` changed + `2` added)**:
   - Changed: `AndroidManifest.xml`, `assets/www/app.js`, `assets/www/hud.css`, `assets/www/worker.js`, `assets/www/maker/maker.js`, `assets/www/maker/maker.css`, `assets/www/maker/src/gamehead.js`, `assets/www/maker/src/photo/texture.js`, `assets/www/maker/src/materials/skin.js`, `assets/www/sfx/works58.ogg`, `assets/www/sfx/works58.json`.
   - Added: `assets/www/audio/names77.opus`, `assets/www/audio/names77.json`.
2. **Real Player Bankroll & Save API**:
   - Cash is stored on `GC.brothers.me.cash` (NOT `GC.money`). After crediting prizes, call `GC.save?.now?.()`.
3. **Watercraft & Water Racing (`NI` & `WaterRace79`)**:
   - Global instance: `GC.waterRace79` (courses: `wr_thames_ski`, `wr_sonning_ski`, `wr_coral_boat`, `wr_palmpoint_gp`).
   - Race boats have `isRace79: true` so `NI.update()` skips idle drift & 600 m despawn while racing.
   - Hydro-Turbo Boost uses `boat.boostT` (`+42%` thrust multiplier in `NI.drive()`).
4. **Three.js Minified Aliases in `app.js`**:
   - `Group = Gt`, `Mesh = at`, `CylinderGeometry = Xt`, `TorusGeometry = Ds`, `SphereGeometry = Be`, `ConeGeometry = ai`, `BoxGeometry = St`, `MeshStandardMaterial = ze`, `MeshBasicMaterial = ps`.
   - For color tinting, prefer alias-independent `mat.color.clone().setHex(hex)`.
5. **Character Creator Skin Codec Invariant (`dev-78`)**:
   - Keep `FOLD_MM = 1.2` in both `texture.js` and `skin.js` as the shared normal/fold codec scale; tame crease intensity by damping/clamping before encoding (`dentT * 0.38`, `±0.45 mm`, `crisp * 0.35`).
6. **Headless Chrome WebGL2 Smoke Testing**:
   - Always launch Chrome with:
     `--no-sandbox --disable-dev-shm-usage --use-gl=angle --use-angle=swiftshader-webgl --enable-unsafe-swiftshader --ignore-gpu-blocklist --autoplay-policy=no-user-gesture-required`
     and viewport `640x360`, closing `/maker/` before opening the main game tab.
   - Verification scripts included: `scripts/smoke_dev79.py`, `scripts/smoke_dev78.py`, `scripts/smoke_dev77.py`, `scripts/test_dev73.mjs`.

---

## 6. Repack, Align & Sign Commands

```bash
python3 scripts/repack_dev78.py \
  Run-the-County-1.9.05-dev-72.apk \
  extracted/assets/www \
  /tmp/dev79-unsigned.apk 1.9.12 10919

zipalign -f -p 4 /tmp/dev79-unsigned.apk /tmp/dev79-aligned.apk

apksigner sign \
  --ks dev-debug.keystore \
  --ks-key-alias androiddebugkey \
  --ks-pass pass:android \
  --key-pass pass:android \
  --v4-signing-enabled false \
  --out Run-the-County-1.9.12-dev-79.apk \
  /tmp/dev79-aligned.apk

zipalign -c -p 4 Run-the-County-1.9.12-dev-79.apk
apksigner verify --verbose --print-certs Run-the-County-1.9.12-dev-79.apk
aapt dump badging Run-the-County-1.9.12-dev-79.apk | head -n 5
```
