#!/bin/sh
# The sounds of Subjugate, laid over one another out of what's in assets/audio/voices already (all of it CC0: see
# assets/audio/CREDITS.md). Needs ffmpeg. Run with: sh scripts/mix-look-voice.sh
cd "$(dirname "$0")/../assets/audio/voices" || exit 1
OUT="-ar 32000 -ac 1 -c:a aac -movflags +faststart -y"
# Before: a heart, slow, three times (made here: a low note that drops), and under it the last of a choir taking breath.
BEAT="sin(2*PI*(46*t+5*(1-exp(-t*18))))*exp(-t*13)"
THUMP="aevalsrc='1.1*($BEAT)+0.75*if(gt(t,0.19),sin(2*PI*(40*(t-0.19)+4*(1-exp(-(t-0.19)*18))))*exp(-(t-0.19)*13),0)':s=32000:d=0.7"
ffmpeg -v error -sseof -2.4 -i rise_afraidofthedark.m4a -i rumble.m4a -f lavfi -i "$THUMP" -f lavfi -i "$THUMP" -f lavfi -i "$THUMP" -filter_complex \
  "[0]lowpass=f=1200,volume=0.5[a];[1]lowpass=f=300,volume=0.6,afade=t=in:d=2[b];[2]adelay=480[x];[3]adelay=1180,volume=1.15[y];[4]adelay=1880,volume=1.3[z];[a][b][x][y][z]amix=5:duration=first:normalize=0,alimiter=limit=0.9:level=0,afade=t=in:d=0.3,afade=t=out:st=2.34:d=0.06" -t 2.4 -b:a 64k $OUT rise_subjugate.m4a
# The look: one deep blow, thunder torn off the top of it, and a long low roll going away over the ground.
ffmpeg -v error -i boom.m4a -i hit_ninekings.m4a -i rumble.m4a -i thunder.m4a -i blast_storm.m4a -filter_complex \
  "[0]asetrate=32000*0.6,aresample=32000,volume=1.25[a];[1]lowpass=f=900,volume=0.5[b];[2]volume=0.8,adelay=120[c];[3]asetrate=32000*0.8,aresample=32000,volume=0.7,adelay=60[d];[4]asetrate=32000*0.75,aresample=32000,volume=0.45,adelay=240[e];[a][b][c][d][e]amix=5:duration=longest:normalize=0,alimiter=limit=0.95:level=0,afade=t=out:st=2.8:d=1.4" -t 4.2 -b:a 72k $OUT hit_subjugate.m4a
