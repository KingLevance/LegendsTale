/* The Settings page of the book. All of it's kept on the device but the arrow, which goes with your mage. */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { setSoundSettings, soundAvailable, useSoundSettings } from '../audio/sound';
import type { Action, Hero } from '../engine/types';
import { usePadKind } from '../pad/usePad';
import { canBuzz } from '../ui/haptics';
import { Button, Choice, page } from '../ui/kit';
import { setButtonLayout, useButtonLayout } from '../ui/layout';
import { Scroll } from '../ui/Press';
import { setNewLook, useNewLook } from '../ui/newlook';
import { setFullBook, useFullBook } from '../ui/room';
import { Credits } from './Credits';

/** One thing that can be set, and what it can be set to. */
function Setting<T extends string | number | boolean>({ name, says, of, on, onPick }: { name: string; says?: string; of: [T, string][]; on: T; onPick: (v: T) => void }) {
  return (
    <View style={[page.card, styles.row]}>
      <View style={styles.what}>
        <Text style={page.name}>{name}</Text>
        {says ? <Text style={page.soft}>{says}</Text> : null}
      </View>
      <View style={styles.picks}>
        {of.map(([v, label]) => <Choice key={label} label={label} says={`${name}: ${label}`} on={v === on} onPress={() => onPick(v)} />)}
      </View>
    </View>
  );
}
const LOUD: [number, string][] = [[0, 'Off'], [0.35, 'Low'], [0.75, 'Medium'], [1, 'High']];
/** Whichever of them it's nearest to. */
const near = (n: number) => LOUD.reduce((a, b) => (Math.abs(b[0] - n) < Math.abs(a[0] - n) ? b : a))[0];

export function SettingsPage({ hero, dispatch, onPadHelp, onLeave, onRedraw }: { hero: Hero; dispatch: (a: Action) => void; onPadHelp: () => void; onLeave: () => void; onRedraw: () => void }) {
  const sound = useSoundSettings();
  const layout = useButtonLayout();
  const full = useFullBook();
  const look = useNewLook();
  const pad = usePadKind();
  const [credits, setCredits] = useState(false);
  return (
    <Scroll key={String(credits)} contentContainerStyle={page.roll}>
      {credits ? (
        <Credits onBack={() => setCredits(false)} />
      ) : (
        <>
          {soundAvailable() ? (
            <>
              <Setting name="Music" of={LOUD} on={near(sound.music)} onPick={(music) => setSoundSettings({ music })} />
              <Setting name="Sound" of={LOUD} on={near(sound.sfx)} onPick={(sfx) => setSoundSettings({ sfx })} />
            </>
          ) : (
            <Text style={page.soft}>Sound arrives with the next app build</Text>
          )}
          {canBuzz() && <Setting name="Vibration" of={[[false, 'Off'], [true, 'On']]} on={sound.buzz > 0} onPick={(on) => setSoundSettings({ buzz: on ? 1 : 0 })} />}
          <Setting name="Fight buttons" says="Where they sit around your thumb." of={[['standard', 'Standard'], ['ring', 'Ring']]} on={layout} onPick={setButtonLayout} />
          <Setting name="This book" of={[[false, 'To one side'], [true, 'Full screen']]} on={full} onPick={setFullBook} />
          <Setting name="Guide arrow" says="Points the way to what you’re following." of={[[false, 'Off'], [true, 'On']]} on={!hero.unguided} onPick={(on) => on === !!hero.unguided && dispatch({ type: 'guide' })} />
          <Setting
            name="Try the new look"
            says="New bodies and faces, still being made. Soldiers, monsters and some outfits are as they were, and so are the portraits."
            of={[['off', 'Off'], ['him', 'Man'], ['her', 'Woman']]}
            on={look}
            onPick={(v) => {
              if (v === look) return;
              setNewLook(v);
              onRedraw();
            }}
          />
          <View style={styles.more}>
            {pad && <Button label="Controller buttons" size={38} onPress={onPadHelp} />}
            <Button label="Credits" size={38} onPress={() => setCredits(true)} />
            <Button label="Go to the title screen" size={38} onPress={onLeave} />
          </View>
        </>
      )}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  what: { flexGrow: 1, flexShrink: 1, flexBasis: 100 },
  picks: { flexDirection: 'row', gap: 5 },
  more: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
});
