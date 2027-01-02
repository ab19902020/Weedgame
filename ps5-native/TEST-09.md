# Preview 09 console test

This checkpoint tests PPSA99195 from the ps5-parity-dev87 branch. It preserves all 18 title files from commit 2583012e. No Android changes, packaging credentials, installer PKG or physical console results are included.

## Make a matched ZIP and checker

Run from ps5-native on Linux with Python 3.11+, Node 24 and the dependencies in parity/README.md. The title, ZIP and checker paths must be fresh. If you already have a verified PPSA99195 folder, skip assembly and use that folder as the first argument to makezip.py.

```sh
python3 assemble09.py /tmp/rtc09
python3 makezip.py /tmp/rtc09/PPSA99195 /tmp/rtc09/Run-the-County-PS5-Preview-09.zip
python3 check.py /tmp/rtc09/Run-the-County-PS5-Preview-09.zip /tmp/rtc09/County-PS5-Check-09.html
node checktest.cjs /tmp/rtc09/County-PS5-Check-09.html /tmp/rtc09/Run-the-County-PS5-Preview-09.zip
```

makezip.py checks the file list, rejects symlinks and verifies each archived file against parity/CONTENTS09.sha256. ZIP timestamps are fixed to the original preview date. The compressed bytes can vary by compressor version. Generate the checker from the exact ZIP you deliver. check.py records digests for 4 MiB blocks. The offline page reads one block at a time and never sends the archive or log anywhere. Where Web Crypto is unavailable it uses CRC-32 for accidental damage only. The page cannot authenticate itself. Keep the checker and the archive together.

## What counts as a successful test

1. Verify the ZIP, extract once and confirm eboot.bin, assets, sce_sys and sce_module inside PPSA99195. Back up saves and check for a title ID conflict before any console change. Stop if the app requires an installer or wants to overwrite anything.
2. On a compatible test setup, record PS5 firmware, PS5Upload version, title recognition and first displayed frame. The app attempts to write /download0/rtc-wgpu09.log. This app-relative path may be unavailable. Use the latest single session where possible. The page scans the last MiB and reports milestones and selected errors. A negative controller handle at frame one can recover.
3. Confirm Free Roam, both sticks, phone radio, car entry, station continuity, touchpad map, shadows and crossing a tile boundary. Open Options and check Endless Swarm. Note missing input, stalls, audio dropout and the last working step. If no log exists record a screenshot with the error code. Remove unrelated account or network information before sharing.
4. Keep actual hardware observations separate from Linux runs. Correct archive bytes and startup messages alone cannot establish rendering quality, performance, audio or gameplay parity.
