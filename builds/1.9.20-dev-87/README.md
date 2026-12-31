# Run the County 1.9.20 dev-87

## Open-world Outbreak

Choose Open World in the outbreak menu. The simulation clock runs past 40 minutes and the existing personal best remains in use. This incident layer is for solo play. Online play and the other zombie modes retain their previous balance.

Moving traffic can lose control in front of the player. A second driver can spin if already approaching from behind. Existing vehicle physics and panic behaviour handle contact and occupants. Car alarms distract some infected. A falling airliner crosses the view when there is suitable terrain, with a mayday warning, banking descent, smoke, a blast and a temporary wreck. The sound pulls nearby infected away from the player. The blast stuns nearby ordinary infected. It cannot randomly kill the player. Wreck geometry is visual only.

The director shuffles patrols, supplies, runners, skids and alarms, with aircraft on a separate timer. Ten-minute steps gradually increase movement and replenishment up to the device population cap. Low health or a crowd within biting distance can grant a short respite. Attack damage and save data remain unchanged.

## Build and verification

Run bash game/build.sh from the repository root, or python3 builds/1.9.20-dev-87/build54.py --from86 game/www once against a clean dev-86 bundle. Run node builds/1.9.20-dev-87/test.cjs game/www/app.js. The test runs 40 synthetic 45-minute timelines and checks traffic and aircraft at 30, 60 and 120 Hz. It tests scheduling and cleanup, not human survival difficulty.

For the standalone Android preview set ANDROID_JAR to the API 35 android.jar and put aapt2 and zipalign on PATH. Run python3 builds/1.9.20-dev-87/package87.py unsigned.apk, then sign with apksigner and verify. This uses the two CountyGame DEX files in builds/1.9.05-dev-72/shell and all files under game/www. Main activity is uk.greencounty.game.CountyGame. The Theatre wrapper from the prior APK is unavailable. Verify native media, controller handling, save import, and frame pacing on device. The test package uk.greencounty.sports0087 has separate app storage.
