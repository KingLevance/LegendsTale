/* The pets on the screen (see engine/pets.ts): who comes with you, how grown each is, what it does, and something to eat. */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { playSfx } from '../audio/sound';
import { ELEMENT_COLOR } from '../engine/content';
import { AGE_NAME, growing, PET_AGES, PET_ELEMENT, PET_KINDS, petAge, PETS, petsOf, type PetKind, SNACK_IDS, SNACKS } from '../engine/pets';
import { asker, held, QUESTS, stepsDone } from '../engine/quests';
import type { Action, Hero } from '../engine/types';
import { Icon } from '../ui/Icon';
import { Bar, Button, page } from '../ui/kit';
import { fonts, paper, type } from '../ui/theme';
import { nameOf } from './Quests';

/** What there is to feed them, in a row. */
export function SnackRow({ snacks }: { snacks: Hero['snacks'] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {SNACK_IDS.map((id) => (
        <View key={id} style={styles.snack} accessible accessibilityLabel={`${snacks?.[id] ?? 0} ${SNACKS[id].many}`}>
          <Icon name={id} size={24} />
          <Text style={styles.count}>{snacks?.[id] ?? 0}</Text>
        </View>
      ))}
    </View>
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
    <View style={[page.card, styles.pet, { borderLeftColor: ELEMENT_COLOR[PET_ELEMENT[kind]] }, here && { backgroundColor: paper.cardOn }]}>
      <View style={{ alignItems: 'center', gap: 4, width: 96 }}>
        <Icon name={`pet_${kind}_${age}`} size={92} />
        <Text style={[page.soft, { textAlign: 'center' }]}>{AGE_NAME[age]} · {PET_ELEMENT[kind][0].toUpperCase() + PET_ELEMENT[kind].slice(1)}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={page.name}>{def.name}</Text>
            <Text style={page.soft}>{def.species}. {def.line}</Text>
          </View>
          {here && onFuss && <Button label="Pet" says={`Pet ${def.name}`} kind="primary" first onPress={onFuss} />}
          <Button label={here ? 'Send home' : 'Bring along'} says={here ? `Send ${def.name} home` : `Bring ${def.name} along`} kind={here ? 'plain' : 'primary'} onPress={() => dispatch({ type: 'pet', id: here ? null : kind })} />
        </View>
        {def.does.map((d, i) => (
          <Text key={d} style={i <= n ? styles.does : styles.later}>{i <= n ? '◆' : '◇'} {i > n ? `${AGE_NAME[PET_AGES[i]]}: ` : ''}{d}</Text>
        ))}
        {more ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <View style={{ flex: 1 }}>
              <Bar of="gold" value={more.share} max={1} height={14} label={`${more.left} more to eat till ${more.next === 'teen' ? 'a teen' : 'fully grown'}`} />
            </View>
            {SNACK_IDS.map((id) => {
              const has = hero.snacks?.[id] ?? 0;
              return (
                <Button
                  key={id}
                  icon={id}
                  label={`+${SNACKS[id].worth}`}
                  says={`Feed ${def.name} a ${SNACKS[id].name}. You have ${has}`}
                  disabled={!has}
                  onPress={() => {
                    dispatch({ type: 'feed', id: kind, snack: id });
                    playSfx(SNACKS[id].worth >= more.left ? 'victory' : 'pickup');
                  }}
                />
              );
            })}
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
      <Text style={page.soft}>You win snacks for them on the King’s Stair: a Spark Biscuit for every step, a Moonberry Tart on every fifth, and a Starfire Cake on every tenth. They come along to ordinary contracts and hunts. They won’t go up the Stair.</Text>
      {rest.map((k) => {
        const q = QUESTS[`pet-${PET_ELEMENT[k]}`];
        if (held(hero, q)) return null;
        return (
          <Text key={k} style={page.soft}>
            <Text style={{ color: paper.link, fontFamily: fonts.title, fontSize: 15 }}>! </Text>
            {stepsDone(hero, q.id) ? `You’re looking for one for ${nameOf(asker(q))}: “${q.name}”.` : `${nameOf(asker(q))} has seen something odd.`}
          </Text>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  pet: { flexDirection: 'row', gap: 12, borderLeftWidth: 7, alignItems: 'center' },
  snack: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  count: { ...type.name, fontSize: 15, color: '#fff3c4' },
  does: { ...type.body, fontSize: 13, lineHeight: 17, color: paper.text },
  later: { ...type.body, fontSize: 13, lineHeight: 17, color: paper.soft },
  grown: { ...type.body, fontFamily: fonts.heavy, color: paper.gold },
});
