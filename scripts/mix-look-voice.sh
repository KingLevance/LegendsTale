#!/bin/sh
# The sounds of Subjugate, laid over one another out of what's in assets/audio/voices already (all of it CC0: see
# assets/audio/CREDITS.md). Needs ffmpeg. Run with: sh scripts/mix-look-voice.sh
cd "$(dirname "$0")/../assets/audio/voices" || exit 1
OUT="-ar 32000 -ac 1 -c:a aac -movflags +faststart -y"
# Before: the last of a choir taking breath, low, and the ground beginning to hum.
ffmpeg -v error -sseof -1.5 -i rise_ninekings.m4a -i rumble.m4a -filter_complex \
  "[0]lowpass=f=1400,volume=0.8[a];[1]lowpass=f=300,volume=0.7,afade=t=in:d=1.2[b];[a][b]amix=2:duration=first:normalize=0,alimiter=limit=0.9:level=0,afade=t=in:d=0.5,afade=t=out:st=1.44:d=0.06" -t 1.5 -b:a 56k $OUT rise_subjugate.m4a
# The look: one deep blow with nothing sharp in it, and a long low roll going away over the ground.
ffmpeg -v error -i boom.m4a -i hit_ninekings.m4a -i rumble.m4a -i blast_wind.m4a -filter_complex \
  "[0]asetrate=32000*0.7,aresample=32000,volume=1.1[a];[1]lowpass=f=900,volume=0.55[b];[2]volume=0.7,adelay=120[c];[3]volume=0.5,adelay=60[d];[a][b][c][d]amix=4:duration=longest:normalize=0,alimiter=limit=0.95:level=0,afade=t=out:st=2.4:d=1.1" -t 3.5 -b:a 64k $OUT hit_subjugate.m4a
