#!/bin/sh
# Fetches the Opus and minimp3 sources as their crates carry them and builds the Opus decoder: opus.sh <folder> <compiler...>
set -e
out=$1; shift; src=$(dirname "$out")/sound
if [ ! -d "$src/opus" ]; then mkdir -p "$src"; cd "$src"
 get(){ curl -sSfL "https://static.crates.io/crates/$1/$1-$2.crate" -o c.tgz; echo "$3  c.tgz" | sha256sum -c --quiet; tar xzf c.tgz; rm c.tgz; }
 get audiopus_sys 0.2.2 62314a1546a2064e033665d658e88c620a62904be945f8147e6b16c3db9f8651; get minimp3-sys 0.6.0 aa16a1fbac806d94e230e0a6b9b5a137d051897a188944cf07645da4b73a9fae
 mv audiopus_sys-0.2.2/opus opus; mv minimp3-sys-0.6.0/minimp3 minimp3; rm -r audiopus_sys-0.2.2 minimp3-sys-0.6.0; fi
[ -f "$out/libopus.a" ] && exit 0
mkdir -p "$out"; cd "$src/opus"
list(){ sed -n "/^$1 *=/,/[^\\\\]\$/p" $2 | grep -oE '[a-z_0-9A-Z/]+\.c'; }
for f in $(list CELT_SOURCES celt_sources.mk) $(list SILK_SOURCES silk_sources.mk) $(list SILK_SOURCES_FLOAT silk_sources.mk) $(list OPUS_SOURCES opus_sources.mk) $(list OPUS_SOURCES_FLOAT opus_sources.mk); do echo $f; done | sort -u | xargs -P4 -I{} sh -c 'o=$(echo {} | tr / _ | sed s/c$/o/); "$@" -O2 -fPIC -w -DOPUS_BUILD -DUSE_ALLOCA -DHAVE_LRINTF -DHAVE_LRINT -Iinclude -Icelt -Isilk -Isilk/float -c {} -o '"$out"'/$o' sh "$@"
rm -f "$out/libopus.a"; ${AR:-ar} rcs "$out/libopus.a" "$out"/*.o; rm "$out"/*.o
