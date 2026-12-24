#!/bin/bash
# opus58.sh WWW OUT : street and character voices at 32 kbit/s mono, the five rg songs at 128 kbit/s, into OUT with the same folders
W=$1; O=$2; mkdir -p $O/audio/barks $O/audio/cal $O/radio
ls $W/audio/barks/*.mp3 $W/audio/cal/*.mp3 | W=$W O=$O xargs -P 3 -I{} bash -c 'r={}; r=${r#$W/}; o=$O/${r%.mp3}.opus; [ -s $o ] || ffmpeg -nostdin -v error -y -i {} -vn -ac 1 -c:a libopus -b:a 32k -vbr on -application audio $o'
for x in rg0 rg1 rg2 rg3 rg4; do [ -s $O/radio/$x.opus ] || ffmpeg -nostdin -v error -y -i $W/radio/$x.mp3 -vn -c:a libopus -b:a 128k -vbr on $O/radio/$x.opus; done
