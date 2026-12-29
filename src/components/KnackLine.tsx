/* A form's knack, wherever a form's shown: what it's called, and what it does. (See engine/knacks.ts.) */
import { StyleSheet, Text, View } from 'react-native';

import { KNACKS } from '../engine/knacks';
import type { OutfitId } from '../engine/types';
import { fonts, paper, radius, type } from '../ui/theme';

export function KnackLine({ of }: { of: OutfitId }) {
  const { name, does } = KNACKS[of];
  return (
    <View style={styles.box} accessible accessibilityLabel={`Knack: ${name}. ${does}`}>
      <Text style={styles.does}>
        <Text style={styles.name}>{name}: </Text>
        {does}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderLeftWidth: 3, borderLeftColor: paper.gold, borderRadius: radius.sm, backgroundColor: 'rgba(255,214,110,0.22)', paddingVertical: 4, paddingHorizontal: 8 },
  does: { ...type.small, color: paper.text, fontSize: 13, lineHeight: 17.5 },
  name: { fontFamily: fonts.heavy, color: paper.gold },
});
