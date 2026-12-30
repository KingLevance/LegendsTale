/* The pets on the screen (see engine/pets.ts): who comes with you, how grown each is, what it does, and something to eat. */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { playSfx } from '../audio/sound';
import { AGE_NAME, growing, growsAt, PET_AGES, PET_ELEMENT, PET_KINDS, petAge, PETS, petsOf, type PetKind, SNACK_IDS, type SnackId, SNACKS } from '../engine/pets';
import { asker, held, QUESTS, stepsDone } from '../engine/quests';
import { testing } from '../engine/testing';
import type { Action, Hero } from '../engine/types';
import { Icon, Signed } from '../ui/Icon';
import { Bar, Button, page } from '../ui/kit';
import { fonts, grad, INK, paper, radius, type } from '../ui/theme';
import { Mark } from './Elements';
import { nameOf } from './Quests';

/** What there is to feed them, in a row. */
export function SnackRow({ snacks, onPaper }: { snacks: Hero['snacks']; onPaper?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {SNACK_IDS.map((id) => (
        <View key={id} style={styles.snack} accessible accessibilityLabel={`${snacks?.[id] ?? 0} ${SNACKS[id].many}`}>
          <Icon name={id} size={24} />
          <Text style={[styles.count, onPaper && { color: paper.text }]}>{snacks?.[id] ?? 0}</Text>
        </View>
      ))}
    </View>
  );
}

/** A button for each sort of snack: press one, and it's eaten. */
export const Snacks = ({ hero, kind, left, dispatch, slim, only }: { /** Just this one. */ only?: SnackId; hero: Hero; kind: PetKind; left: number; dispatch: (a: Action) => void; /** There's no room for its picture. */ slim?: boolean }) =>
  SNACK_IDS.filter((id) => !only || id === only).map((id) => {
    const has = hero.snacks?.[id] ?? 0;
    return (
      <Button
        key={id}
        icon={slim ? undefined : id}
        size={slim ? 30 : undefined}
        label={`+${SNACKS[id].worth}`}
        says={`Feed ${PETS[kind].name} a ${SNACKS[id].name}. You have ${has}`}
        disabled={!has}
        onPress={() => {
          dispatch({ type: 'feed', id: kind, snack: id });
          playSfx(SNACKS[id].worth >= left ? 'victory' : 'pickup');
        }}
      />
    );
  });

/** Who to see about one you haven't got (or nothing, if nobody's seen it yet). */
function petHint(hero: Hero, kind: PetKind): string | null {
  const q = QUESTS[`pet-${PET_ELEMENT[kind]}`];
  if (held(hero, q)) return null;
  return stepsDone(hero, q.id) ? `You’re looking for one for ${nameOf(asker(q))}: “${q.name}”.` : `${nameOf(asker(q))} has seen something odd.`;
}

/** One of them by itself, down the side of the bag (see Inventory.tsx): yours, or one you've yet to meet. */
export function PetAbout({ hero, kind, slim, dispatch }: { hero: Hero; kind: PetKind; /** There's no room for all of it. */ slim?: boolean; dispatch: (a: Action) => void }) {
  if (hero.pets?.[kind] === undefined)
    return (
      <>
        <Text style={styles.mystery}>?</Text>
        <Text style={styles.pick}>A pet you haven’t met yet</Text>
        <Signed name="lock" style={page.soft}>{petHint(hero, kind) ?? 'Nobody’s seen this one yet. Help the others first, and somebody will.'}</Signed>
      </>
    );
  const def = PETS[kind];
  const age = petAge(hero, kind);
  const n = PET_AGES.indexOf(age);
  const fed = hero.pets[kind];
  const more = growing(kind, fed);
  const till = growsAt(kind)[n] ?? growsAt(kind)[1];
  const here = hero.pet === kind;
  return (
    <>
      <View style={styles.head}>
        <View style={styles.frame}><Icon name={`pet_${kind}_${age}`} size={slim ? 74 : 92} /></View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={styles.pick}>{def.name}</Text>
          <View style={styles.kind}><Mark of={PET_ELEMENT[kind]} size={17} /><Text style={[page.link, { flex: 1 }]}>{def.species}</Text></View>
          {here ? <Text style={styles.withYou}>✓ With you</Text> : <Text style={styles.away}>In the Pet Room{slim ? '' : ', at Lantern House'}</Text>}
        </View>
      </View>
      <Button wide label={here ? 'To the Pet Room' : 'Bring along'} says={here ? `Send ${def.name} to the Pet Room, at Lantern House` : `Bring ${def.name} along`} kind={here ? 'plain' : 'primary'} size={36} onPress={() => dispatch({ type: 'pet', id: here ? null : kind })} />
      {testing(hero) && (
        <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="radiogroup">
          {PET_AGES.map((a) => <View key={a} style={{ flex: 1 }}><Button wide label={AGE_NAME[a]} says={`Testing: ${def.name} as ${a === 'baby' ? 'a baby' : a === 'teen' ? 'a teen' : 'a grown-up'}`} kind={a === age ? 'primary' : 'plain'} size={30} onPress={() => dispatch({ type: 'petAge', id: kind, age: a })} /></View>)}
        </View>
      )}
      <View style={[page.card, styles.doing]}>
        <View style={styles.between}>
          <Text style={page.name}>{AGE_NAME[age]}</Text>
          <Text style={page.soft}>{more ? `Next: ${AGE_NAME[more.next]}` : 'All grown up'}</Text>
        </View>
        <Bar of="gold" value={Math.min(fed, till)} max={till} height={17} label={more ? `Eaten ${fed} / ${till}` : 'Full'} />
        {more && (
          <View style={styles.between}>
            {SNACK_IDS.map((id) => (
              <View key={id} style={{ alignItems: 'center', gap: 2 }}>
                <View style={styles.snack}><Icon name={id} size={slim ? 20 : 24} /><Text style={[styles.count, { color: paper.text }]} accessibilityLabel={`${hero.snacks?.[id] ?? 0} ${SNACKS[id].many}`}>{hero.snacks?.[id] ?? 0}</Text></View>
                <Snacks only={id} hero={hero} kind={kind} left={more.left} dispatch={dispatch} slim />
              </View>
            ))}
          </View>
        )}
      </View>
      <Text style={[page.name, { color: paper.head }]}>What {def.name} can do</Text>
      {def.does.map((d, i) => (
        <View key={d} style={[styles.can, i > n && styles.cant]} accessible accessibilityLabel={i > n ? `Not yet. ${AGE_NAME[PET_AGES[i]]}: ${d}` : d}>
          <Text style={[styles.when, i <= n && { color: paper.good }]}>{i <= n ? '✓' : AGE_NAME[PET_AGES[i]]}</Text>
          <Text style={[styles.does, { flex: 1 }, i > n && { color: paper.soft }]}>{d}</Text>
        </View>
      ))}
      <Text style={page.soft}>{def.line}</Text>
      <Text style={page.soft}>Fish for snacks at the Sky Dock, or win them on the King’s Stair. Your pet comes with you to ordinary contracts, on hunts, and up the Stair.</Text>
    </>
  );
}

function Pet({ hero, kind, dispatch, onFuss }: { hero: Hero; kind: PetKind; dispatch: (a: Action) => void; onFuss?: () => void }) {
  const def = PETS[kind];
  const fed = hero.pets![kind]!;
  const age = petAge(hero, kind);
  const n = PET_AGES.indexOf(age);
  const more = growing(kind, fed);
  const here = hero.pet === kind;
  return (
    <View style={[page.card, styles.pet, here && { backgroundColor: paper.cardOn }]}>
      <View style={{ alignItems: 'center', gap: 4, width: 96 }}>
        <Icon name={`pet_${kind}_${age}`} size={92} />
        <Text style={[page.soft, { textAlign: 'center' }]}>{AGE_NAME[age]} · {PET_ELEMENT[kind][0].toUpperCase() + PET_ELEMENT[kind].slice(1)}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={page.name}>{def.name}</Text>
            <Text style={page.soft}>{def.species}. {def.line}</Text>
            {here ? <Text style={styles.withYou}>✓ With you</Text> : <Text style={styles.away}>In the Pet Room, at Lantern House</Text>}
          </View>
          {here && onFuss && <Button label="Pet" says={`Pet ${def.name}`} kind="primary" first onPress={onFuss} />}
          <Button label={here ? 'To the Pet Room' : 'Bring along'} says={here ? `Send ${def.name} to the Pet Room, at Lantern House` : `Bring ${def.name} along`} kind={here ? 'plain' : 'primary'} onPress={() => dispatch({ type: 'pet', id: here ? null : kind })} />
        </View>
        {def.does.map((d, i) => (
          <Text key={d} style={i <= n ? styles.does : styles.later}>{i <= n ? '◆' : '◇'} {i > n ? `${AGE_NAME[PET_AGES[i]]}: ` : ''}{d}</Text>
        ))}
        {more ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <View style={{ flex: 1 }}>
              <Bar of="gold" value={more.share} max={1} height={14} label={`${more.left} more to eat till ${more.next === 'teen' ? 'a teen' : 'fully grown'}`} />
            </View>
            <Snacks hero={hero} kind={kind} left={more.left} dispatch={dispatch} />
          </View>
        ) : (
          <Text style={styles.grown}>All grown up.</Text>
        )}
      </View>
    </View>
  );
}

export function PetsPage({ hero, dispatch, onFuss }: { hero: Hero; dispatch: (a: Action) => void; onFuss?: () => void }) {
  // (Whoever's with you first.)
  const mine = [...petsOf(hero)].sort((a, b) => Number(b === hero.pet) - Number(a === hero.pet));
  const rest = PET_KINDS.filter((k) => !mine.includes(k));
  return (
    <>
      {mine.map((k) => <Pet key={k} hero={hero} kind={k} dispatch={dispatch} onFuss={onFuss} />)}
      <Text style={page.soft}>They eat snacks. You can fish for those off the Sky Dock, at the edge of the city, or win them on the King’s Stair: a Spark Biscuit for every step, a Moonberry Tart on every fifth, and a Starfire Cake on every tenth. The one that’s with you comes along to ordinary contracts, on hunts, and up the Stair too. The others stay in the Pet Room at Lantern House, where you can go and see them.</Text>
      {rest.map((k) => {
        const hint = petHint(hero, k);
        return hint && (
          <Text key={k} style={page.soft}>
            <Text style={{ color: paper.link, fontFamily: fonts.title, fontSize: 15 }}>! </Text>
            {hint}
          </Text>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  frame: { borderRadius: radius.md, borderWidth: 2, borderColor: INK, overflow: 'hidden', ...grad('#3a2d8c', '#5a47bc', '#2b2070') },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  doing: { gap: 4, paddingHorizontal: 8, paddingVertical: 6 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  can: { flexDirection: 'row', gap: 7, backgroundColor: 'rgba(255,250,232,0.86)', borderWidth: 1.5, borderColor: paper.edge, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
  cant: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  when: { fontFamily: fonts.heavy, fontSize: 12.5, lineHeight: 17, color: paper.gold },
  pet: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  snack: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  count: { ...type.name, fontSize: 15, color: '#fff3c4' },
  does: { ...type.body, fontSize: 13, lineHeight: 17, color: paper.text },
  later: { ...type.body, fontSize: 13, lineHeight: 17, color: paper.soft },
  pick: { ...type.title, fontSize: 18, lineHeight: 22, color: paper.head },
  withYou: { ...type.name, color: paper.good, fontSize: 14 },
  away: { ...type.small, color: paper.soft, fontSize: 13, lineHeight: 17 },
  mystery: { fontFamily: fonts.title, fontSize: 54, lineHeight: 62, color: paper.soft, alignSelf: 'center' },
  grown: { ...type.body, fontFamily: fonts.heavy, color: paper.gold },
});
