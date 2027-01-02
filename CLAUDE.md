# Run the County · PS5 continuation

## Current checkpoint • Preview 14, the full port

PPSA99200, in [ps5-native/full](ps5-native/full/README.md). Run `python3 ps5-native/assemble14.py /tmp/rtc14` from the branch root. Adds the DualSense, 4K and 120 Hz output, in-between pictures, built house fronts and better light to Preview 13. Nothing has run on a PS5 yet.

## Earlier checkpoint • Preview 13

Previews 1 to 12 rewrote parts of the game natively. From Preview 13 the console runs the game's own dev-87 script, in [ps5-native/full](ps5-native/full/README.md). Continue there. Run `python3 ps5-native/assemble13.py /tmp/rtc13` from the branch root for PPSA99199. Nothing has run on a PS5 yet.

## Earlier checkpoint • Preview 12

Read [the native guide](ps5-native/parity/README.md). Run `python3 ps5-native/assemble12.py /tmp/rtc12` from the branch root for PPSA99198. Optionally append the path to an existing PPSA99197 folder. The result is a verified application directory. This release has no signed installer PKG. Preserve Android and earlier releases. The following Preview 06 instructions are historical.

Use the [PS5 branch](https://github.com/ab19902020/Weedgame/tree/ps5-parity-dev87) of ab19902020/Weedgame. The dev-87 source and Preview 06 baseline are at 3b1007e9bcf693168c8328ea2ba3f721ca8e67d0. Work on a child branch and keep main and earlier previews intact.

Read [AGENTS.md](AGENTS.md), [game/README.md](game/README.md), [PS5 build instructions](ps5-native/README.md), [task breakdown](ps5-native/HANDOFF.md) and [native project notes](ps5-native/parity/README.md).

## What you have

* The original game is 1.9.20 dev-87. Use game/www as the reference. Change editable layers per AGENTS.md. Rebuild in a clean working copy with `bash game/build.sh`. The baseline rebuild matched app.js, worker.js, hud.css and index.html byte for byte.
* The active console code is in ps5-native/parity. Preview 06 uses native wgpu over GL and a limited gameplay implementation. Original missions, menus and the full simulation still need integration. There is no verified PS5 hardware run.
* The experimental original JavaScript scene bridge in ps5-native/parity/runtime runs on Linux separately. It does not yet drive the console executable. Keep test saves isolated from player data.
* The full handoff ZIP adds an assembled PPSA99192 folder to the active source snapshot. Keep it outside commits. The compact source ZIP omits game/www, prebuilt packages and assembled output. Use the GitHub branch to recover those inputs. Neither ZIP contains installed toolchains, Git history or unrelated historical builds.

## Verify Preview 06

From the full ZIP root on Linux, check the assembled title before making changes.

```sh
(cd PPSA99192 && sha256sum -c ../ps5-native/parity/CONTENTS06.sha256)
```

From GitHub, use the versions in ps5-native/README.md and a fresh output directory.

```sh
python3 ps5-native/assemble06.py /tmp/county-ps5
```

Assembly uses a prebuilt executable. For C++ or Rust edits follow the source compilation instructions in the parity directory and give the next build a new version.

## Next tasks

Re-run the crowd regression and scene test in ps5-native/parity/runtime. Inspect distant crowd batches, animated animal instances and vehicles before bringing this runtime onto hardware. The unsupported counter does not detect every incorrect transform. Work on contact and cover tests, third-person weapon attachment, arms, original inventory and controller parity in the native path. Check the hardware log and frame timing separately. Do not claim console compatibility from Linux tests.
