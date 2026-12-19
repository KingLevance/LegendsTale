/* The game's own icons: round painted badges (drawn by scripts/make-icons.cjs into assets/icons). Anything that isn't one
   of them is shown as text, so an emoji still works where there's no badge for it yet. */
import React from 'react';
import { Image, ImageSourcePropType, Text } from 'react-native';

const ICONS: Record<string, ImageSourcePropType> = {
  firebolt: require('../../assets/icons/firebolt.png'),
  fireball: require('../../assets/icons/fireball.png'),
  meteor: require('../../assets/icons/meteor.png'),
  flamewave: require('../../assets/icons/flamewave.png'),
  frostshard: require('../../assets/icons/frostshard.png'),
  icelance: require('../../assets/icons/icelance.png'),
  frostnova: require('../../assets/icons/frostnova.png'),
  blizzard: require('../../assets/icons/blizzard.png'),
  spark: require('../../assets/icons/spark.png'),
  chainlightning: require('../../assets/icons/chainlightning.png'),
  thunderclap: require('../../assets/icons/thunderclap.png'),
  volley: require('../../assets/icons/volley.png'),
  arcaneorb: require('../../assets/icons/arcaneorb.png'),
  mend: require('../../assets/icons/mend.png'),
  ward: require('../../assets/icons/ward.png'),
  staff: require('../../assets/icons/staff.png'),
  grimoire: require('../../assets/icons/grimoire.png'),
  sword: require('../../assets/icons/sword.png'),
  chains: require('../../assets/icons/chains.png'),
  scythe: require('../../assets/icons/scythe.png'),
  gauntlets: require('../../assets/icons/gauntlets.png'),
  bow: require('../../assets/icons/bow.png'),
  spear: require('../../assets/icons/spear.png'),
  daggers: require('../../assets/icons/daggers.png'),
  hammer: require('../../assets/icons/hammer.png'),
  fans: require('../../assets/icons/fans.png'),
  talismans: require('../../assets/icons/talismans.png'),
  cannon: require('../../assets/icons/cannon.png'),
  jump: require('../../assets/icons/jump.png'),
  blink: require('../../assets/icons/blink.png'),
  special: require('../../assets/icons/special.png'),
  target: require('../../assets/icons/target.png'),
  outfitWizard: require('../../assets/icons/outfitWizard.png'),
  outfitKnight: require('../../assets/icons/outfitKnight.png'),
  outfitRanger: require('../../assets/icons/outfitRanger.png'),
  outfitWild: require('../../assets/icons/outfitWild.png'),
  outfitLich: require('../../assets/icons/outfitLich.png'),
  outfitDread: require('../../assets/icons/outfitDread.png'),
  contracts: require('../../assets/icons/contracts.png'),
  robes: require('../../assets/icons/robes.png'),
};

export function Icon({ name, size }: { name?: string | null; size: number }) {
  if (!name) return null;
  const source = ICONS[name];
  if (!source) return <Text style={{ fontSize: size * 0.72, width: size, textAlign: 'center', color: '#fff' }}>{name}</Text>;
  return <Image source={source} style={{ width: size, height: size }} />;
}
