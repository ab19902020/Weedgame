# Run the County for PS5

**Current native work is [Preview 07](parity/README.md), PPSA99193.** From the repository root run `python3 ps5-native/assemble07.py /tmp/rtc07` or append the path to an existing PPSA99192 folder to reuse the full map. This installs the prebuilt Preview 07 overlay into a fresh verified folder. For source changes recompile with parity/build.sh. Earlier Preview 06 assembly instructions still provide the exact full map input. Use the new package07.py for mountable FFPKG output. Android and the separate original JavaScript runtime remain independent. The older Preview 06 executable does not include these changes.

**Work on [parity](parity).** This is a partial native port of 1.9.20 dev-87. The working branch is ps5-parity-dev87 in ab19902020/Weedgame. The original game is in [game/www](../game/www). See [the handoff](HANDOFF.md) before starting. Never edit generated web files directly.

## Assemble Preview 06

On Linux use Python 3.11+, Node 24.24.0 with bundled zlib 1.4-02826db and Bash. Allow 8 GB of free workspace beyond the checkout. From the repository root run

```sh
python3 ps5-native/assemble06.py /tmp/county-ps5
```

This restores the verified Preview 04 archive, unpacks the dev-87 worker inputs, runs the original tile worker for all 6,035 tiles, installs the prebuilt Preview 06 executable and metadata, then checks every file against [CONTENTS06.sha256](parity/CONTENTS06.sha256). The resulting folder is /tmp/county-ps5/PPSA99192. Existing output folders are preserved. An interrupted conversion can reuse the same work directory. Set JOBS=2 to lower memory use. Use a clean work directory for changed inputs. An already generated Preview 06 detail.bin can be passed as a second argument. The 1.4 GB generated detail archive is rebuilt locally to avoid duplicating it in Git.

For Preview 05 use `python3 ps5-native/assemble05.py /tmp/county-ps5`. Preview 05 and 06 accept the same detail.bin. For Preview 04, run `python3 ps5-native/restore.py` from the root. The script checks the 69 package parts and four compressed worker-input parts by hashing each assembled file. It writes Run-the-County-PS5-WGPU-04.zip under ps5-native. The overlay files alone cannot run. SHA256SUMS also records earlier local archive identities for comparison.

## Cal in Preview 06

![Standing, walking, crouching, sprinting and kicking on Linux](Cal-06-Linux.jpg)

Press L3 to toggle crouch. Circle punches and Square kicks while on foot. Melee affects infected in outbreak mode. Square remains the handbrake while driving.

## Evidence

* [Preview 06 Linux screens](County-WGPU-06-Linux.jpg) and [build and test instructions](parity/README.md)
* [Original JS scene experiment](parity/runtime/README.md) and [actual Linux readback](QuickJS-06-Linux.jpg)
* [Preview 04 source](wgpu04), [Preview 03 source](wgpu03), [Preview 02 source](preview02)

Hardware startup, frame rate, input, memory pressure and audio remain unverified. The console package runs native gameplay and a limited original script. The separate QuickJS experiment draws a subset of the original live scene on Linux. The two paths still need integration.
