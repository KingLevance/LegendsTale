#!/bin/bash
# The magical pets, from the models as they came (a folder of <kind>_<age>.glb) to assets/models/pet_<kind>_<age>.glb.
#   scripts/pack-pets.sh <folder> <scratch folder> [name ...]
cd "$(dirname "$0")/.." || exit 1
from=$1; tmp=$2; shift 2
one() {
  local n=$1 tris=9000 tex=1024
  case $n in *_baby) tris=4500 tex=512;; *_teen) tris=6500 tex=512;; esac
  blender -b -P scripts/prep-pets.py -- "$from/$n.glb" "$tmp/$n.glb" $tris $tex 2>&1 | grep -E "PET|PART|rror"
  # (All but the rays, that are all wing, are given bones.)
  case $n in skyray_*) ;; *) blender -b -P scripts/rig-pets.py -- "$tmp/$n.glb" "$tmp/${n}_rig.glb" 2>&1 | grep -E "BARE [1-9]|rror"; mv "$tmp/${n}_rig.glb" "$tmp/$n.glb";; esac
  node scripts/pack-snow.mjs "$tmp/$n.glb" "assets/models/pet_$n.glb"
}
export -f one; export from tmp
[ $# -gt 0 ] || set -- $(cd "$from" && ls *_baby.glb *_teen.glb *_adult.glb | sed 's/\.glb$//')
printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'one {}'
