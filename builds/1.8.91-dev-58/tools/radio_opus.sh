#!/bin/bash
# radio_opus.sh WWW : the radio tracks become Opus (a third smaller, same sound), so the installer stays under 400 MB. The five nightclub tracks
# (rg0 to rg4) stay MP3, because the club plays them straight from the file; only the cover pictures inside them go. Safe to run twice.
R=$(realpath "$1")/radio; export R
one(){ f=$1; o=$R/${f%.*}.opus; case $f in blc/*|history/*|theo*) A="-ac 1 -b:a 38k";; *) A="-b:a 124k";; esac
 ffmpeg -v error -y -i "$R/$f" -map 0:a -map_metadata -1 -ar 48000 -c:a libopus -vbr on -compression_level 10 -application audio $A "$o" && rm "$R/$f"; }
strip(){ f=$R/$1; ffmpeg -v error -y -i "$f" -map 0:a -map_metadata -1 -c copy "$f.tmp.mp3" && rm "$f" && mv "$f.tmp.mp3" "$f"; }
export -f one strip
cd "$R"; ls *.mp3 *.m4a blc/*.mp3 history/*.mp3 2>/dev/null | grep -v '^rg[0-4]' | xargs -r -P 4 -I{} bash -c 'one {}'
ls rg[0-4].mp3 | xargs -r -P 4 -I{} bash -c 'strip {}'; du -sm "$R"
