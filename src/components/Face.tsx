/* You, in the corner of the screen and at the head of your own page: how you look, and your level on a shield. */
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { outfitSeen } from '../engine/game';
import type { Hero } from '../engine/types';
import { useFace } from '../ui/faces';
import { Icon } from '../ui/Icon';
import { formArt, OUTFIT_ICON } from '../ui/icons';
import { Art } from '../ui/kit';
import { useNewLook } from '../ui/newlook';
import { fonts, shade } from '../ui/theme';

/** The picture by itself. In the new look it's one taken of you as you are (see ui/faces.ts; `as`: of you looking like that, whether
    or not that's who's in the world); till there is one, it's whoever's on the outfit's card, in the same ring. */
export function Likeness({ hero, size, as }: { hero: Hero; size: number; as?: string }) {
  const look = useNewLook();
  const taken = useFace(as);
  const id = outfitSeen(hero).id;
  if (look === 'off') return <Icon name={OUTFIT_ICON(id)} size={size} />;
  if (taken) return <Image source={{ uri: taken }} style={{ width: size, height: size }} fadeDuration={0} />;
  const rim = size * 0.055;
  return (
    <View style={[styles.ring, { width: size, height: size, borderRadius: size / 2, borderWidth: rim }]}>
      <View style={[styles.ground, { borderRadius: size / 2 }]}>
        <Icon name={formArt({ id }).art} size={size * 0.84} />
      </View>
    </View>
  );
}

export const Face = ({ hero, size = 52 }: { hero: Hero; size?: number }) => (
  <View accessible accessibilityLabel={`Level ${hero.level}`} style={{ width: size, height: size + 6 }}>
    <Likeness hero={hero} size={size} />
    <View style={styles.level}>
      <Art of="level" w={25} h={26.5} style={StyleSheet.absoluteFill} />
      <Text style={styles.levelText}>{hero.level}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  ring: { borderColor: '#d09a4a', backgroundColor: '#1a1230' },
  ground: { flex: 1, overflow: 'hidden', backgroundColor: '#f0e2d6', alignItems: 'center', justifyContent: 'flex-end' },
  level: { position: 'absolute', left: -3, bottom: 0, width: 25, height: 26.5, alignItems: 'center', justifyContent: 'center' },
  levelText: { ...shade, fontFamily: fonts.title, fontSize: 11.5, lineHeight: 15, color: '#ffffff', marginBottom: 2, textShadowRadius: 1 },
});
