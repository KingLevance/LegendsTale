/* The Notes page of the book: what you've written down, by name, and whichever of it's open beside it (see engine/notes.ts). */
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { notesOf } from '../engine/notes';
import type { Hero } from '../engine/types';
import { page } from '../ui/kit';
import { Scroll } from '../ui/Press';
import { fonts, paper, type } from '../ui/theme';
import { Split } from './Board';

export function NotesPage({ hero }: { hero: Hero }) {
  const all = notesOf(hero);
  const [on, setOn] = useState('story');
  const n = all.find((o) => o.id === on) ?? all[0];
  return (
    <Split items={all.map((o) => ({ id: o.id, icon: o.icon, name: o.title, sub: '', head: o.head }))} on={n.id} onPick={setOn}>
      <Scroll key={n.id} style={{ flex: 1 }} contentContainerStyle={styles.page}>
        <Text style={styles.title}>{n.title}</Text>
        {n.from && <Text style={page.link}>Found on {n.from}</Text>}
        {n.text.map((t) => <Text key={t} style={styles.text}>{t}</Text>)}
      </Scroll>
    </Split>
  );
}

const styles = StyleSheet.create({
  page: { gap: 8, padding: 13, paddingBottom: 18 },
  title: { ...type.title, fontSize: 19, lineHeight: 23, color: paper.head },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: paper.text },
});
