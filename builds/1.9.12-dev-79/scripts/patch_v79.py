#!/usr/bin/env python3
"""
patch_v79.py IN_APP OUT_APP

dev-79 Studio s3-pro Real Cast Voice Polish + Version Bump (1.9.11 -> 1.9.12):
  - Tightens NameVO77 carrier+name crossfade overlap for seamless studio s3-pro DEZ voice flow
  - Bumps runtime version 1.9.11 -> 1.9.12 (bht, save version, AS)
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:200]!r}")
    return src.replace(old, new, 1)


def main():
    inp, outp = sys.argv[1:3]
    s = Path(inp).read_text()
    s = rep(s, 't += Math.max(0.05, dur - 0.022);', 't += Math.max(0.05, dur - 0.035);', 'V79a: tighter studio s3-pro splice overlap')
    s = rep(s, 'var bht="1.9.11"', 'var bht="1.9.12"', 'V79b: bump bht 1.9.11 -> 1.9.12')
    s = rep(s, 'version:"1.9.11"', 'version:"1.9.12"', 'V79c: bump save version 1.9.11 -> 1.9.12')
    s = rep(s, 'AS="1.9.11"', 'AS="1.9.12"', 'V79d: bump GC.version AS 1.9.11 -> 1.9.12')
    Path(outp).write_text(s)
    print(f"dev-79 studio voice splice & v1.9.12 bump applied cleanly ({len(s)} bytes)")


if __name__ == "__main__":
    main()
