# Run the County audio review for Claude

Base is 1.8.97 dev-64 at c7f244bb. Review this branch independently of chatgpt/world-audit. The owner wants all existing voiceovers kept. Give the new mix a listening pass before including it in a release.

## Integration

Take the audio commit with all 16 Ogg Vorbis files in game/www/sfx/county67. Run these from the root to regenerate the playable bundle and test.

```sh
bash game/build.sh
node builds/1.8.97-dev-64/tools/audio67.cjs
```

On a newer build port src/audio67.js and patches/99_zzzzzzzzz_audio67.py into the active build first. Recheck each matching line if the patcher reports a mismatch. Package the rebuilt game/www including sfx/county67. No signing, release or version bump here. For an A/B comparison set enabled to false in src/audio67.js, rebuild and reload. The old banks remain available. Each new sound is decoded once per context on demand or at mode preparation. A failed request stays off until reload.

## Listening route

| Scene | What to check |
| --- | --- |
| Dry street, rain, then indoors | street and rain follow the existing traffic and rain filters. Listen for shelter changes and speech intelligibility. |
| The Works story and Overtime, then Last Bus | works and bus have different beds. Exit while loading and check for silence. Street infected keep their own mix. |
| Stadium football | crowd follows the stands mix. Check goals, commentary and closing the match. |
| Surfing and parachuting | coast starts on paddle and stops on release. drop replaces only the open canopy loop when ready. |
| Brawl | impact0–3 rotate under hits and counters. Blocks and misses keep original sounds. |
| Racing | pass replaces a fast dry traffic pass during a race when loaded. Compare wet roads and ordinary traffic. This is positional traffic, not a scripted race sound. |
| Aviation | jet follows the existing jet level. Check approach and shutdown. Prop and fighter cues stay separate. |
| Weapons | Every third eligible outdoor sample for pistol/heavy, ak/carbine or shotgun/sawnoff can use pistol, rifle or pump respectively. Compare interiors, rapid fire, distant shots, brass and reloads. |

The new effects were generated with OpenAI Sound and edited into mono 32 kHz loops and one-shots. No new dialogue or music. Other activities retain their current sounds. No save or gameplay changes intended.

## Checks and limits

The original 3,594 audio files and 70 SFX files had readable duration metadata. All 3,411 entries across the five voice indexes resolved to Opus files. No live speech synthesis API was found in the rebuilt app. Keep the credited pre-rendered speech, including mixed banks. Radio tracks were left alone.

Build and Node syntax checks passed. The test checks assets and uses mock Web Audio nodes for cancellation, duplicate starts, cleanup, failed fetch/decode and shot rotation. New clips decoded offline. No Android playback, in-game loudness comparison, frame-time or thermal measurement yet. Check on phone speakers and headphones with music on and off, including repeated mode changes and background/resume. Adjust or omit individual layers after listening.
