/* You, in the corner of the screen and at the head of your own page: how you look, and your level on a shield. */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { outfitSeen } from '../engine/game';
import type { Hero } from '../engine/types';
import { Icon } from '../ui/Icon';
import { OUTFIT_ICON } from '../ui/icons';
import { Art } from '../ui/kit';
import { fonts, shade } from '../ui/theme';

export const Face = ({ hero, size = 52 }: { hero: Hero; size?: number }) => (
  <View accessible accessibilityLabel={`Level ${hero.level}`} style={{ width: size, height: size + 6 }}>
    <Icon name={OUTFIT_ICON(outfitSeen(hero).id)} size={size} />
    <View style={styles.level}>
      <Art of="level" w={25} h={26.5} style={StyleSheet.absoluteFill} />
      <Text style={styles.levelText}>{hero.level}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  level: { position: 'absolute', left: -3, bottom: 0, width: 25, height: 26.5, alignItems: 'center', justifyContent: 'center' },
  levelText: { ...shade, fontFamily: fonts.title, fontSize: 11.5, lineHeight: 15, color: '#ffffff', marginBottom: 2, textShadowRadius: 1 },
});
