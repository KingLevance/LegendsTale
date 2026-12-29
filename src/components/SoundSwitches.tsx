/* Sound, music and shaking, each on or off (kept on the device): on the title screen, and in the middle of a fight. */
import { StyleSheet, Text, View } from 'react-native';

import { setSoundSettings, soundAvailable, useSoundSettings } from '../audio/sound';
import { canBuzz } from '../ui/haptics';
import { page } from '../ui/kit';
import { Press } from '../ui/Press';
import { fonts, INK, paper } from '../ui/theme';

const Setting = ({ name, on, onPress }: { name: string; on: boolean; onPress: () => void }) => (
  <Press onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={`${name}: ${on ? 'On' : 'Off'}`} hitSlop={5} style={pill.setting}>
    <View style={[pill.lamp, on && pill.lampOn]} />
    <Text style={[pill.settingText, !on && { color: paper.soft }]}>{name}: {on ? 'On' : 'Off'}</Text>
  </Press>
);

/** (Says so if this copy of the app was built before sound.) */
export function SoundSwitches() {
  const s = useSoundSettings();
  if (!soundAvailable()) return <Text style={page.soft}>Sound arrives with the next app build</Text>;
  return (
    <>
      <Setting name="Sound" on={s.sfx > 0} onPress={() => setSoundSettings({ sfx: s.sfx > 0 ? 0 : 1 })} />
      <Setting name="Music" on={s.music > 0} onPress={() => setSoundSettings({ music: s.music > 0 ? 0 : 0.75 })} />
      {canBuzz() && <Setting name="Vibration" on={s.buzz > 0} onPress={() => setSoundSettings({ buzz: s.buzz > 0 ? 0 : 1 })} />}
    </>
  );
}

export const pill = StyleSheet.create({
  settings: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  setting: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: paper.card, borderWidth: 1.5, borderColor: paper.line, borderRadius: 17, paddingHorizontal: 12 },
  settingText: { fontFamily: fonts.heavy, fontSize: 12.5, lineHeight: 17, color: paper.text },
  lamp: { width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: INK, backgroundColor: '#b7a27c' },
  lampOn: { backgroundColor: '#3fd45c' },
});
