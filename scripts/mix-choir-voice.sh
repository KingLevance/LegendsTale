#!/bin/sh
# The sounds of Choir of Blades, laid over one another out of what's in assets/audio/voices already (all of it CC0: see
# assets/audio/CREDITS.md). Needs ffmpeg. Run with: sh scripts/mix-choir-voice.sh
cd "$(dirname "$0")/../assets/audio/voices" || exit 1
OUT="-ar 32000 -ac 1 -c:a aac -movflags +faststart -y"
# Up: everything that was stood in the ground, gone up as dust and drawn together, and the last of it on its way down.
ffmpeg -v error -i rise_thousanddawns.m4a -i rise_genesis.m4a -i dive.m4a -filter_complex \
  "[0]volume=0.8[a];[1]volume=0.55[b];[2]volume=0.5,adelay=1500[c];[a][b][c]amix=3:duration=first:normalize=0,alimiter=limit=0.93:level=0,afade=t=out:st=2.44:d=0.06" -t 2.5 -b:a 56k $OUT rise_bladechoir.m4a
# Down: one very large sword, all the way in; and glass, ringing on after it.
ffmpeg -v error -i hit_heavenpiercer.m4a -i hit_scales_for.m4a -i blast_light.m4a -i clang_big.m4a -i rumble.m4a -filter_complex \
  "[0]volume=0.75[a];[1]volume=0.5[b];[2]volume=0.5[c];[3]volume=0.55,adelay=60[d];[4]volume=0.45,adelay=200[e];[a][b][c][d][e]amix=5:duration=longest:normalize=0,alimiter=limit=0.95:level=0,afade=t=out:st=3.6:d=1.2" -t 4.8 -b:a 64k $OUT hit_bladechoir.m4a
