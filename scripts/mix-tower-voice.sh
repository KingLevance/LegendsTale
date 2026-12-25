#!/bin/sh
# The sounds of The Long Way Down, laid over one another out of what's in assets/audio/voices already (all of it CC0: see
# assets/audio/CREDITS.md). Needs ffmpeg. Run with: sh scripts/mix-tower-voice.sh
cd "$(dirname "$0")/../assets/audio/voices" || exit 1
OUT="-ar 32000 -ac 1 -c:a aac -movflags +faststart -y"
# Up: rock taking weight, a choir under it, and all of it climbing.
ffmpeg -v error -i rise_colossus.m4a -i rise_gravemoon.m4a -i dive.m4a -filter_complex \
  "[0]volume=0.8[a];[1]volume=0.55[b];[2]volume=0.35[c];[a][b][c]amix=3:duration=first:normalize=0,alimiter=limit=0.93:level=0,afade=t=out:st=2.94:d=0.06" -t 3 -b:a 56k $OUT rise_longwaydown.m4a
# Down: the foot of it, and then course after course for as long as it takes, and the last of it (at 1.81).
ffmpeg -v error -i hit_colossus.m4a -i hit_gravemoon.m4a -i rumble.m4a -i slam.m4a -i blast_earth.m4a -filter_complex \
  "[3]asplit=5[s1][s2][s3][s4][s5];[s1]volume=0.4,adelay=380[h1];[s2]volume=0.36,adelay=720[h2];[s3]volume=0.4,adelay=1080[h3];[s4]volume=0.36,adelay=1420[h4];[s5]volume=0.75,adelay=1810[h5];
   [0]volume=0.75[a];[1]volume=0.4[b];[2]volume=0.6,adelay=250[c];[4]volume=0.5[d];[a][b][c][d][h1][h2][h3][h4][h5]amix=9:duration=longest:normalize=0,alimiter=limit=0.95:level=0,afade=t=out:st=4.2:d=1.2" -t 5.4 -b:a 64k $OUT hit_longwaydown.m4a
