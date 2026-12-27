/* In the Pet Room at Lantern House: Mr. Tuck, and whichever of the pets you've gone up to. (What he says is in
   engine/petroom.ts; the room and everybody in it, in world/petden.ts and world/petroom.ts.) */
import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AGE_NAME, growing, petAge, PETS, type PetKind, SNACK_IDS } from '../engine/pets';
import { tuckTalk } from '../engine/petroom';
import type { TowerLine } from '../engine/tower';
import type { Action, Hero } from '../engine/types';
import { Bar, Button, Enter, page, Sheet, Shut, Speech } from '../ui/kit';
import { paper, type } from '../ui/theme';
import { SPEAKER } from '../world/exam';
import { SnackRow, Snacks } from './Pets';

/** (How many times he's been asked: he's got more than one thing to say.) */
let asked = 0;
export function TuckPanel({ hero, onView, dispatch, onDone }: { hero: Hero; onView: (c: { n: number; who: string; view: TowerLine['view'] } | null) => void; dispatch: (a: Action) => void; onDone: () => void }) {
  const [lines] = useState(() => tuckTalk(hero, asked));
  const [i, setI] = useState(0);
  const line = lines[i];
  const view = useEffectEvent(onView);
  useEffect(() => view({ n: i, who: lines[i].who, view: lines[i].view }), [i, lines]);
  useEffect(() => () => view(null), []);
  return (
    <Speech
      dim="transparent"
      who={SPEAKER[line.who].name}
      color={SPEAKER[line.who].color}
      text={line.text}
      onPress={() => {
        if (i < lines.length - 1) return setI(i + 1);
        asked++;
        dispatch({ type: 'lookedIn' });
        onDone();
      }}
    />
  );
}

/** One of them, close to: along the bottom, so there's the pet itself to look at. */
export function GuestPanel({ hero, kind, dispatch, onFuss, onClose }: { hero: Hero; kind: PetKind; dispatch: (a: Action) => void; onFuss: () => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const def = PETS[kind];
  const age = petAge(hero, kind);
  const more = growing(kind, hero.pets?.[kind] ?? 0);
  const mine = hero.pet === kind;
  return (
    <View pointerEvents="box-none" style={[styles.foot, { paddingBottom: Math.max(8, insets.bottom), paddingLeft: insets.left + 12, paddingRight: insets.right + 12 }]} {...{ dataSet: { panel: '1' } }}>
      <Enter style={styles.box}>
        <Sheet inner={styles.in}>
          <View style={styles.row}>
            <Text style={styles.name}>{def.name}</Text>
            <Text style={[page.soft, { flex: 1 }]} numberOfLines={1}>{def.species} · {AGE_NAME[age]}{mine ? ' · With you' : ''}</Text>
            {more && <SnackRow snacks={hero.snacks} onPaper />}
            <Shut onPress={onClose} />
          </View>
          <View style={styles.row}>
            <Button first label="Pet" says={`Pet ${def.name}`} kind="primary" size={38} onPress={onFuss} />
            {more ? (
              <>
                <View style={{ flex: 1 }}>
                  <Bar of="gold" value={more.share} max={1} height={14} label={`${more.left} more to eat till ${more.next === 'teen' ? 'a teen' : 'fully grown'}`} />
                  <Text style={styles.left}>{SNACK_IDS.some((id) => hero.snacks?.[id]) ? `Feed ${def.name} a snack:` : 'No snacks left. They’re won on the King’s Stair.'}</Text>
                </View>
                <Snacks hero={hero} kind={kind} left={more.left} dispatch={dispatch} />
              </>
            ) : (
              <Text style={styles.line}>{def.line}</Text>
            )}
            <Button label={mine ? 'Stay here' : 'Bring along'} says={mine ? `Leave ${def.name} here` : `Bring ${def.name} along`} size={38} onPress={() => dispatch({ type: 'pet', id: mine ? null : kind })} />
          </View>
        </Sheet>
      </Enter>
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'center' },
  box: { width: '100%', maxWidth: 720 },
  in: { paddingVertical: 8, paddingHorizontal: 14, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { ...type.title, fontSize: 20, lineHeight: 24, color: paper.head },
  left: { ...type.small, color: paper.soft, fontSize: 12, lineHeight: 15, marginTop: 2 },
  line: { ...type.body, flex: 1, fontSize: 13.5, lineHeight: 17, color: paper.text },
});
