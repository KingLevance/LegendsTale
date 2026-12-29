/* The pets on the screen (see engine/pets.ts): who comes with you, how grown each is, what it does, and something to eat. */
import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { playSfx } from '../audio/sound';
import { AGE_NAME, growing, PET_AGES, PET_ELEMENT, PET_KINDS, petAge, PETS, petsOf, type PetKind, SNACK_IDS, SNACKS } from '../engine/pets';
import { asker, held, QUESTS, stepsDone } from '../engine/quests';
import { testing } from '../engine/testing';
import type { Action, Hero } from '../engine/types';
import { Icon, Signed } from '../ui/Icon';
import { Bar, Button, page } from '../ui/kit';
import { fonts, paper, type } from '../ui/theme';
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
export const Snacks = ({ hero, kind, left, dispatch, slim }: { hero: Hero; kind: PetKind; left: number; dispatch: (a: Action) => void; /** There's no room for its picture. */ slim?: boolean }) =>
  SNACK_IDS.map((id) => {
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
export function PetAbout({ hero, kind, dispatch }: { hero: Hero; kind: PetKind; dispatch: (a: Action) => void }) {
  const slim = useWindowDimensions().width < 760;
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
  const more = growing(kind, hero.pets[kind]);
  const here = hero.pet === kind;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={`pet_${kind}_${age}`} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={styles.pick}>{def.name}</Text>
          <Text style={page.soft}>{def.species} · {AGE_NAME[age]}</Text>
          {here ? <Text style={styles.withYou}>✓ With you</Text> : <Text style={styles.away}>In the Pet Room, at Lantern House</Text>}
        </View>
      </View>
      <Button wide label={here ? 'To the Pet Room' : 'Bring along'} says={here ? `Send ${def.name} to the Pet Room, at Lantern House` : `Bring ${def.name} along`} kind={here ? 'plain' : 'primary'} size={36} onPress={() => dispatch({ type: 'pet', id: here ? null : kind })} />
      {testing(hero) && (
        <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="radiogroup">
          {PET_AGES.map((a) => <View key={a} style={{ flex: 1 }}><Button wide label={AGE_NAME[a]} says={`Testing: ${def.name} as ${a === 'baby' ? 'a baby' : a === 'teen' ? 'a teen' : 'a grown-up'}`} kind={a === age ? 'primary' : 'plain'} size={30} onPress={() => dispatch({ type: 'petAge', id: kind, age: a })} /></View>)}
        </View>
      )}
      {more ? (
        <>
          <Bar of="gold" value={more.share} max={1} height={14} label={`${more.left} more to eat till ${more.next === 'teen' ? 'a teen' : 'fully grown'}`} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {SNACK_IDS.map((id) => <View key={id} style={{ flex: 1, alignItems: 'center' }}>{slim && <Icon name={id} size={24} />}<Text style={styles.owned}>{hero.snacks?.[id] ?? 0} left</Text></View>)}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: slim ? 'space-around' : 'space-between' }}>
            <Snacks hero={hero} kind={kind} left={more.left} dispatch={dispatch} slim={slim} />
          </View>
        </>
      ) : (
        <Text style={styles.grown}>All grown up.</Text>
      )}
      {def.does.map((d, i) => (
        <Text key={d} style={i <= n ? styles.does : styles.later}>{i <= n ? '◆' : '◇'} {i > n ? `${AGE_NAME[PET_AGES[i]]}: ` : ''}{d}</Text>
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
  pet: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  snack: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  count: { ...type.name, fontSize: 15, color: '#fff3c4' },
  does: { ...type.body, fontSize: 13, lineHeight: 17, color: paper.text },
  later: { ...type.body, fontSize: 13, lineHeight: 17, color: paper.soft },
  pick: { ...type.title, fontSize: 18, lineHeight: 22, color: paper.head },
  withYou: { ...type.name, color: paper.good, fontSize: 14 },
  away: { ...type.small, color: paper.soft, fontSize: 13, lineHeight: 17 },
  owned: { ...type.small, flex: 1, textAlign: 'center', color: paper.soft, fontSize: 11.5, lineHeight: 14 },
  mystery: { fontFamily: fonts.title, fontSize: 54, lineHeight: 62, color: paper.soft, alignSelf: 'center' },
  grown: { ...type.body, fontFamily: fonts.heavy, color: paper.gold },
});
