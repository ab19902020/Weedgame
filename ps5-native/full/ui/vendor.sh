#!/bin/sh
# Puts a changed copy of blitz-dom in vendor/. The change lets SVG icons take fill and stroke from the style sheet.
set -e
cd "$(dirname "$0")"; V=0.3.0-beta.8
[ -f vendor/blitz-dom/.patched ] && cmp -s svg-style.patch vendor/blitz-dom/.patched && exit 0
rm -rf vendor/blitz-dom; mkdir -p vendor
S=$(ls -d ${CARGO_HOME:-$HOME/.cargo}/registry/src/*/blitz-dom-$V | head -1)
cp -r "$S" vendor/blitz-dom; chmod -R u+w vendor/blitz-dom
patch -s -d vendor/blitz-dom -p1 < svg-style.patch; cp svg-style.patch vendor/blitz-dom/.patched
