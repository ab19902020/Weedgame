# Run the County for PS5

**Work on [parity](parity).** This is a partial native port of 1.9.20 dev-87. The working branch is ps5-parity-dev87 in ab19902020/Weedgame. The original game is in [game/www](../game/www). See [the handoff](HANDOFF.md) before starting. Never edit generated web files directly.

## Assemble Preview 05

On Linux use Python 3.11+, Node 24.24.0 with bundled zlib 1.4-02826db and Bash. Allow 8 GB of free workspace beyond the checkout. From the repository root run

```sh
python3 ps5-native/assemble05.py /tmp/county-ps5
```

This restores the verified Preview 04 archive, unpacks the dev-87 worker inputs, runs the original tile worker for all 6,035 tiles, installs the prebuilt Preview 05 executable and metadata, then checks every file against [CONTENTS.sha256](parity/CONTENTS.sha256). The resulting folder is /tmp/county-ps5/PPSA99191. Existing output folders are preserved. An interrupted conversion can reuse the same work directory. Set JOBS=2 to lower memory use. Use a clean work directory for changed inputs. An already generated Preview 05 detail.bin can be passed as a second argument. The 1.4 GB generated detail archive is rebuilt locally to avoid duplicating it in Git.

For the prior build only, run `python3 ps5-native/restore.py` from the root. The script checks the 69 package parts and four compressed worker-input parts by hashing each assembled file. It writes Run-the-County-PS5-WGPU-04.zip under ps5-native. The overlay files alone cannot run. SHA256SUMS also records earlier local archive identities for comparison.

## Evidence

* [Preview 05 Linux screens](County-WGPU-05-Linux.jpg) and [build and test instructions](parity/README.md)
* [Original JS scene experiment](parity/runtime/README.md) and [actual Linux readback](QuickJS-scene-Linux.jpg)
* [Preview 04 source](wgpu04), [Preview 03 source](wgpu03), [Preview 02 source](preview02)

Hardware startup, frame rate, input, memory pressure and audio remain unverified. The console package runs native gameplay and a limited original script. The separate QuickJS experiment draws a subset of the original live scene on Linux. The two paths still need integration.
