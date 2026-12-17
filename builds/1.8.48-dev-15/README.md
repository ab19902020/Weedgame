# Run the County 1.8.48 dev-15

Single signed Android APK, version code 10855, 383331198 bytes.
SHA-256 e277ccfac102e824514cf6fde92181fbf40aec1c5877b54049b865b55de5614b

From this directory run `python3 restore.py /path/to/Run-the-County-1.8.45-dev-12.apk` to reconstruct and verify the full signed installer. Original base SHA-256 9518fbf507e3dfcafaca7e2cd2dcd9284653532f7f2e3506823f4db3e7681d81. The data files contain the changes since dev-12, including the RG interface, nightlife assets and music. Only the resulting APK is installed.

For development, upgrade.py targets the bundled dev-14 game. Place the original Run-the-County-1.8.47-dev-14.apk and Running the County (Remastered).mp3 alongside it. The original playlist.tsv is used for removal numbering. Use Python 3, Node, Java and Android build tools with a private untracked .key and RTC_PASS to run bash build48.sh. Then run node test48.cjs and python verify48.py with FFmpeg. Never commit signing material. The root web project is maintained separately.

The new track plays on Shart Berkshire and County Nights. Removed tracks 5, 12, 23, 24 and 25 plus their DJ introductions. Radio stations retain playback queues and positions locally. Nightclubs have independent bookmarks. Tests exercise radio state using simulated media events. Gameplay on Android still requires a device check.
