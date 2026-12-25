/* Title screen: Magacia lives behind it, with your mage in the plaza. Continue your career, or name a new mage and pick
   a school of magic (the mage shows each one off as you pick it). There's room for a few mages: the row at the top of
   the panel goes from one to another. */
import { router, useIsFocused } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { playSfx, setSoundSettings, soundAvailable, useSoundSettings } from '../audio/sound';
import { Animated, Platform, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { usePad } from '../pad/usePad';
import { PadLayer, Press as Pressable, Scroll as ScrollView } from '../ui/Press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ELEMENT_COLOR, RANKS, SCHOOLS, SPELLS, STAFFS } from '../engine/content';
import { seenAs, newGame, rankOf, resonanceOf, robeColorOf } from '../engine/game';
import { testing } from '../engine/testing';
import type { GameState, School } from '../engine/types';
import { useGame } from '../store/GameProvider';
import { canBuzz } from '../ui/haptics';
import { Icon, Signed } from '../ui/Icon';
import { SPELL_ICON } from '../ui/icons';
import { LoadingScreen } from '../ui/LoadingScreen';
import { colors } from '../ui/theme';
import { isForged, titled } from '../engine/stairgifts';
import { GameCanvas } from '../world/GameCanvas';
import type { Look } from '../world/scene';
import { ShowcaseRuntime } from '../world/showcase';

const NATIVE = Platform.OS !== 'web';
const GOLD_DARK = '#a5781f';
const INK = '#2a1d05';

function lookOf(state: GameState): Look {
  const { staff } = state.hero.loadout;
  return { robe: robeColorOf(state.hero), appearance: seenAs(state.hero), orb: ELEMENT_COLOR[STAFFS[staff].element], teams: ['#3f7fe0', '#d8433a'], weapon: staff, resonance: resonanceOf(state.hero), forged: isForged(state.hero, staff) };
}

/** The opening loading screen is shown once a launch: come back to the title later and Magacia is already in memory. */
let opened = false;

export default function TitleScreen() {
  const { state, slot, loading } = useGame();
  // Up from the first moment until the town behind the menu is drawn; the menu waits under it and makes its entrance
  // as it lifts. (`held` ends as it starts to fade, `boot` when it has gone.)
  const [boot, setBoot] = useState<{ k: number; note: string } | null>(() => (opened ? null : { k: 0.03, note: 'Opening your ledger…' }));
  const [held, setHeld] = useState(!opened);
  const [veil] = useState(() => new Animated.Value(1));
  const loaded = useCallback((k: number, note: string) => setBoot((b) => b && { k, note }), []);
  const lift = useCallback(() => {
    if (opened) return;
    opened = true;
    setHeld(false);
    Animated.timing(veil, { toValue: 0, duration: 500, useNativeDriver: NATIVE }).start(() => setBoot(null));
  }, [veil]);
  // (Whatever goes wrong, nobody is left looking at a loading screen.)
  useEffect(() => {
    const t = setTimeout(lift, 30000);
    return () => clearTimeout(t);
  }, [lift]);
  return (
    <View style={styles.fill}>
      {/* A new mage, or a returning one, gets a fresh world behind the menu. */}
      {!loading && <Title key={state ? `hero-${slot}-${state.hero.name}` : `new-${slot}`} held={held} onLoad={loaded} onOpen={lift} />}
      {boot && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: veil }]} pointerEvents={held ? 'auto' : 'none'}>
          <LoadingScreen kicker="Mage for hire" title="LEGENDSTALE" note={boot.note} progress={boot.k} />
        </Animated.View>
      )}
    </View>
  );
}

function Title({ held, onLoad, onOpen }: { held: boolean; onLoad: (k: number, note: string) => void; onOpen: () => void }) {
  const { state, saves, slot, choose, dispatch, startNewGame, abandonGame } = useGame();
  const [name, setName] = useState('');
  const [school, setSchool] = useState<School>('fire');
  const [retiring, setRetiring] = useState(false);
  const [credits, setCredits] = useState(false);
  const [runtime] = useState(() => new ShowcaseRuntime(state ?? newGame(1, '', 'fire')));
  const [curtain] = useState(() => new Animated.Value(1));
  const [enter] = useState(() => new Animated.Value(0));
  const focused = useIsFocused();
  usePad(focused, null);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const look = lookOf(state ?? newGame(1, '', 'fire'));
  const panelWidth = Math.min(400, Math.max(300, width * 0.44));

  // The panel and the name slide in as the screen opens (once the loading screen is lifting, when the game has just started).
  useEffect(() => {
    if (!held) Animated.timing(enter, { toValue: 1, duration: 550, delay: 150, useNativeDriver: NATIVE }).start();
  }, [enter, held]);

  // The world fades up from the dark once it's drawn, and the mage shows off their school.
  const ready = () => {
    onOpen();
    Animated.timing(curtain, { toValue: 0, duration: 900, useNativeDriver: NATIVE }).start();
    setTimeout(() => runtime.flourish(SCHOOLS[state?.hero.school ?? 'fire'].spell), 700);
  };

  const pick = (id: School) => {
    setSchool(id);
    runtime.flourish(SCHOOLS[id].spell);
  };
  const begin = () => {
    startNewGame(name, school);
    router.push('/play');
  };
  const retire = () => {
    if (retiring) abandonGame();
    else setRetiring(true);
  };

  const slide = { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] };
  const drop = { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }] };
  const hero = state?.hero;
  const wins = hero ? Object.values(hero.completed).reduce((n, k) => n + k, 0) : 0;

  return (
    <View style={styles.fill}>
      {focused && <GameCanvas key={`${look.robe}-${look.orb}-${look.weapon}-${JSON.stringify(look.appearance)}`} runtime={runtime} look={look} backdrop shift={0.16} onLoad={onLoad} onReady={ready} />}
      <Animated.View pointerEvents="none" style={[styles.curtain, { opacity: curtain }]} />

      {/* The name, top left, over the sky. */}
      <Animated.View pointerEvents="none" style={[styles.logo, { top: insets.top + 18, left: insets.left + 28 }, drop]}>
        <Text style={styles.title}>LEGENDSTALE</Text>
        <View style={styles.taglineChip}>
          <Text style={styles.tagline}>Mage for hire · Wars fought · Fees negotiable</Text>
        </View>
      </Animated.View>

      {/* The panel, on the right. */}
      <PadLayer on={focused && !held}>
      <Animated.View style={[styles.panel, { width: panelWidth, top: insets.top + 14, bottom: insets.bottom + 14, right: insets.right + 18 }, slide]}>
        <ScrollView contentContainerStyle={styles.panelBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {!credits && saves.some((s) => s) && (
            <View style={styles.mages}>
              {saves.map((s, i) => (
                <MageTab key={i} mage={s} on={i === slot} onPress={() => i !== slot && choose(i)} />
              ))}
            </View>
          )}
          {credits ? (
            <Credits onBack={() => setCredits(false)} />
          ) : hero ? (
            <>
              <Text style={styles.kicker}>WELCOME BACK</Text>
              <Text style={styles.heroName} numberOfLines={1}>
                {titled(hero)}
              </Text>
              <Text style={[styles.heroRank, { color: SCHOOLS[hero.school].color }]}>
                {RANKS[rankOf(hero.renown)].name} of the {SCHOOLS[hero.school].name}
              </Text>
              <View style={styles.stats}>
                <Stat label="Level" value={hero.level} />
                <Stat label="Gold" value={hero.gold} tint={colors.gold} />
                <Stat label="Foes felled" value={hero.kills} />
                <Stat label="Contracts won" value={wins} />
              </View>
              <BigButton label="Continue" onPress={() => router.push('/play')} />
              <Pressable onPress={retire} accessibilityRole="button" style={styles.textButton}>
                <Text style={[styles.textButtonLabel, retiring && { color: colors.danger }]}>{retiring ? 'Tap again to retire this mage for good' : 'Retire this mage'}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.kicker}>A NEW MAGE ARRIVES IN MAGACIA</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your mage's name"
                placeholderTextColor="rgba(243,245,250,0.4)"
                selectionColor={colors.trim}
                style={styles.input}
                maxLength={20}
                returnKeyType="done"
                onSubmitEditing={begin}
              />
              <Text style={styles.label}>Choose your school</Text>
              {(Object.keys(SCHOOLS) as School[]).map((id) => {
                const s = SCHOOLS[id];
                const on = school === id;
                return (
                  <Pressable key={id} onPress={() => pick(id)} style={[styles.school, on && { borderColor: s.color, backgroundColor: `${s.color}26` }]} accessibilityRole="button" accessibilityLabel={s.name} accessibilityState={{ selected: on }}>
                    <View style={[styles.badge, { borderColor: s.color, backgroundColor: on ? `${s.color}55` : `${s.color}22` }]}>
                      <Icon name={SPELL_ICON(s.spell)} size={32} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.schoolName, { color: on ? s.color : colors.text }]}>{s.name}</Text>
                      {on ? (
                        <>
                          <Text style={styles.schoolText} numberOfLines={1}>
                            {s.description.split('. ')[0]}.
                          </Text>
                          <Text style={[styles.schoolSpell, { color: s.color }]} numberOfLines={1}>
                            {SPELLS[s.spell].name}: {SPELLS[s.spell].description}
                          </Text>
                        </>
                      ) : (
                        <Text style={styles.schoolText} numberOfLines={1}>
                          {SPELLS[s.spell].name}: {SPELLS[s.spell].description}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                );
              })}
              <BigButton label="Begin" onPress={begin} />
            </>
          )}
          {!credits && hero && (
            <Pressable onPress={() => dispatch({ type: 'testing', on: !testing(hero) })} accessibilityRole="switch" accessibilityState={{ checked: testing(hero) }} accessibilityLabel="Testing: everything unlocked" style={[styles.testing, testing(hero) && styles.testingOn]}>
              <Signed name="testing" size={20} style={styles.testingName}>Testing: {testing(hero) ? 'On' : 'Off'}</Signed>
              <Text style={styles.schoolText}>{testing(hero) ? 'Every weapon, form and spell is yours to try. Turn it off to go back to your own.' : 'Try every weapon, form and spell, free. Your own gear is kept safe.'}</Text>
            </Pressable>
          )}
          {!credits && <SoundRow onCredits={() => setCredits(true)} />}
        </ScrollView>
      </Animated.View>
      </PadLayer>
    </View>
  );
}

/** One of the mages kept here, to be played; or room for another. */
function MageTab({ mage, on, onPress }: { mage: GameState | null; on: boolean; onPress: () => void }) {
  const hero = mage?.hero;
  const tint = hero ? SCHOOLS[hero.school].color : colors.trim;
  return (
    <Pressable
      onPress={() => {
        playSfx('tap');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={hero ? `Play ${hero.name}, level ${hero.level}` : 'New mage'}
      style={[styles.mage, { borderColor: on ? tint : 'rgba(255,255,255,0.1)' }, on && { backgroundColor: `${tint}26` }]}
    >
      {hero ? <Icon name={SPELL_ICON(SCHOOLS[hero.school].spell)} size={24} /> : <Text style={styles.magePlus}>+</Text>}
      <Text style={[styles.mageName, on && { color: colors.text }]} numberOfLines={1}>
        {hero ? hero.name : 'New'}
      </Text>
      {hero && <Text style={styles.mageLevel}>Lv {hero.level}</Text>}
    </Pressable>
  );
}

/** The settings under the panel: sound and music, each on or off (kept on the device), and the credits. Says so if
    this copy of the app was built before sound. */
function SoundRow({ onCredits }: { onCredits: () => void }) {
  const s = useSoundSettings();
  return (
    <View style={styles.settings}>
      {soundAvailable() ? (
        <>
          <Pressable onPress={() => setSoundSettings({ sfx: s.sfx > 0 ? 0 : 1 })} accessibilityRole="switch" accessibilityState={{ checked: s.sfx > 0 }} style={styles.textButton}>
            <Text style={styles.textButtonLabel}>Sound: {s.sfx > 0 ? 'On' : 'Off'}</Text>
          </Pressable>
          <Pressable onPress={() => setSoundSettings({ music: s.music > 0 ? 0 : 0.75 })} accessibilityRole="switch" accessibilityState={{ checked: s.music > 0 }} style={styles.textButton}>
            <Text style={styles.textButtonLabel}>Music: {s.music > 0 ? 'On' : 'Off'}</Text>
          </Pressable>
          {canBuzz() && (
            <Pressable onPress={() => setSoundSettings({ buzz: s.buzz > 0 ? 0 : 1 })} accessibilityRole="switch" accessibilityState={{ checked: s.buzz > 0 }} style={styles.textButton}>
              <Text style={styles.textButtonLabel}>Vibration: {s.buzz > 0 ? 'On' : 'Off'}</Text>
            </Pressable>
          )}
        </>
      ) : (
        <Text style={[styles.textButtonLabel, styles.textButton]}>Sound arrives with the next app build</Text>
      )}
      <Pressable onPress={onCredits} accessibilityRole="button" style={styles.textButton}>
        <Text style={styles.textButtonLabel}>Credits</Text>
      </Pressable>
    </View>
  );
}

/** Who made the art and sound the game is built from (every third-party asset belongs here, as well as in the
    CREDITS.md files and the README). */
const CREDITS: { what: string; who: string; license?: string }[] = [
  { what: 'Characters', who: 'KayKit Character Packs: Adventurers and Skeletons, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Nation armies', who: 'Paladin, Black Knight and Orc Brute from KayKit Mystery Monthly; Ranger, Rogue, Skeleton Rogue and Necromancer from the KayKit Character Packs, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Forms', who: 'Ninja, Vampire, Witch, Tiefling, Cleric, Plant Warrior, Avian and Toy Soldier from KayKit Mystery Monthly, Druid from KayKit Adventurers 2.0, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Battlefields', who: 'KayKit Medieval Hexagon Pack, Forest Nature Pack, Dungeon Remastered and Halloween Bits, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Animations', who: 'KayKit Character Animations, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Animals', who: 'The cats, horses, sheep, hares, frogs and birds of every map: made for this game with Meshy AI (meshy.ai) and finished in Blender', license: 'Original' },
  { what: 'Great summons', who: 'The colossus, storm drake, water wyrm, archer of light, phoenix, winged judge, snowman, snow wolf, yeti and mammoth: made for this game with Meshy AI (meshy.ai) and finished in Blender', license: 'Original' },
  { what: 'Icons', who: 'Glyphs from game-icons.net, by Lorc, Delapouite and the other contributors (set in the game\'s badges)', license: 'CC BY 3.0' },
  { what: 'Weapons', who: 'KayKit Fantasy Weapons Bits, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Spell effects', who: 'Particle Pack by Kenney (kenney.nl)', license: 'CC0 1.0' },
  { what: 'Fire and blast effects', who: '"FlameBlast" and "Fire" sprite sheets from Babylon.js Assets by the Babylon.js team (github.com/BabylonJS/Assets). Changed: turned to greyscale and resized.', license: 'CC BY 4.0 (creativecommons.org/licenses/by/4.0)' },
  { what: 'Hit and explosion animations', who: '"Hit Animation" and "2D Explosion Animations #2" by Sinestesia (OpenGameArt)', license: 'CC0 1.0' },
  { what: 'Slash effects', who: '"Slash Effect Collection" by MetaShinryu (OpenGameArt)', license: 'CC0 1.0' },
  { what: 'Sound effects', who: 'SFX Kit by Wyzowl', license: 'CC0 1.0' },
  { what: 'Great spells, heard', who: 'Mixed for the game from recordings on OpenGameArt by rubberduck, artisticdude, StarNinjas, NenadSimic, Joth, EZduzziteh, WuxiaScrub, qubodup and Zodik', license: 'CC0 1.0' },
  { what: 'Music', who: '"Battle Theme A" and "Town Theme RPG" by cynicmusic (cynicmusic.com, pixelsphere.org); "The Final Battle" by skrjablin; "Determined Pursuit" by Emma_MA; "The Fire Dragon" by Umplix; "Lament for a Warrior’s Soul" by RandomMind; "Epic Endgame Cinematic" by cynicmusic. From OpenGameArt.', license: 'CC0 1.0' },
  { what: 'Spell sounds', who: 'Made for the game' },
];

function Credits({ onBack }: { onBack: () => void }) {
  return (
    <>
      <Text style={styles.kicker}>CREDITS</Text>
      <Text style={styles.schoolText}>LegendsTale is built with art and sound shared freely by these creators. Thank you!</Text>
      {CREDITS.map((c) => (
        <View key={c.what} style={styles.credit}>
          <Text style={styles.creditWhat}>{c.what}</Text>
          <Text style={styles.creditWho}>{c.who}</Text>
          {c.license ? <Text style={styles.creditLicense}>{c.license}</Text> : null}
        </View>
      ))}
      <BigButton label="Back" onPress={onBack} />
    </>
  );
}

function Stat({ label, value, tint }: { label: string; value: number; tint?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, tint ? { color: tint } : null]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/** The big gold button, with a raised edge that presses in. */
function BigButton({ label, onPress }: { label: string; onPress: () => void }) {
  const press = () => {
    playSfx('open');
    onPress();
  };
  return (
    <Pressable first back={label === 'Back'} onPress={press} accessibilityRole="button" style={({ pressed }) => [styles.big, pressed && styles.bigDown]}>
      <Text style={styles.bigLabel}>{label}</Text>
    </Pressable>
  );
}

const shadow = { textShadowColor: 'rgba(20,10,40,0.85)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } };

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  curtain: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.bg },
  logo: { position: 'absolute', alignItems: 'flex-start', gap: 6 },
  title: { color: colors.trim, fontSize: 44, fontWeight: '900', letterSpacing: 6, ...shadow },
  taglineChip: { backgroundColor: 'rgba(20,16,48,0.6)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1, borderColor: 'rgba(233,196,106,0.35)' },
  tagline: { color: colors.text, fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
  panel: {
    position: 'absolute',
    backgroundColor: 'rgba(22,18,52,0.84)',
    borderColor: 'rgba(233,196,106,0.45)',
    borderWidth: 1.5,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  panelBody: { padding: 16, gap: 8, flexGrow: 1, justifyContent: 'center' },
  mages: { flexDirection: 'row', gap: 6 },
  mage: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 2, paddingVertical: 4, paddingHorizontal: 4, backgroundColor: 'rgba(255,255,255,0.04)' },
  magePlus: { color: colors.trim, fontSize: 22, fontWeight: '900', lineHeight: 24 },
  mageName: { color: colors.muted, fontSize: 11, fontWeight: '800' },
  mageLevel: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  kicker: { color: colors.trim, fontSize: 11, fontWeight: '900', letterSpacing: 2 },
  label: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 2 },
  input: { backgroundColor: 'rgba(255,255,255,0.07)', borderColor: 'rgba(255,255,255,0.16)', borderWidth: 1, color: colors.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9, fontSize: 16, fontWeight: '600' },
  school: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7, paddingHorizontal: 9, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.04)' },
  badge: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  schoolName: { fontWeight: '900', fontSize: 15 },
  schoolText: { color: colors.muted, fontSize: 12 },
  schoolSpell: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  heroName: { color: colors.text, fontSize: 30, fontWeight: '900' },
  heroRank: { fontSize: 14, fontWeight: '800', marginTop: -4 },
  stats: { flexDirection: 'row', gap: 8, marginVertical: 4 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
  statValue: { color: colors.text, fontSize: 18, fontWeight: '900' },
  statLabel: { color: colors.muted, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  big: { backgroundColor: colors.trim, borderRadius: 14, paddingVertical: 11, alignItems: 'center', borderBottomWidth: 4, borderColor: GOLD_DARK, marginTop: 4 },
  bigDown: { borderBottomWidth: 1, marginTop: 7 },
  bigLabel: { color: INK, fontSize: 18, fontWeight: '900', letterSpacing: 1 },
  textButton: { alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 8 },
  testing: { borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)', paddingVertical: 7, paddingHorizontal: 10, marginTop: 4 },
  testingOn: { borderColor: colors.trim, backgroundColor: 'rgba(233,196,106,0.12)' },
  testingName: { color: colors.text, fontSize: 13, fontWeight: '900' },
  settings: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 2 },
  credit: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, paddingVertical: 7, paddingHorizontal: 10, gap: 2 },
  creditWhat: { color: colors.trim, fontSize: 11, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase' },
  creditWho: { color: colors.text, fontSize: 13, fontWeight: '600' },
  creditLicense: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  textButtonLabel: { color: colors.muted, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
});
