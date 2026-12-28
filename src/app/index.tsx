/* Title screen: Magacia lives behind it, with your mage in the plaza. Continue your career, or name a new mage and pick
   a school of magic (the mage shows each one off as you pick it). There's room for a few mages: the row at the top of
   the panel goes from one to another. */
import { router, useIsFocused } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { setButtonLayout, useButtonLayout } from '../ui/layout';
import { loadSoundSettings, playSfx, setMusic, setSoundSettings, soundAvailable, useSoundSettings } from '../audio/sound';
import { Animated, Platform, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { usePad } from '../pad/usePad';
import { PadLayer, Press as Pressable, Scroll as ScrollView } from '../ui/Press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ELEMENT_COLOR, MAX_LEVEL, OUTFITS, RANKS, SCHOOLS, SPELLS, STAFFS } from '../engine/content';
import { glowOf } from '../engine/enchant';
import { outfitSeen, seenAs, newGame, rankOf, resonanceOf, robeColorOf } from '../engine/game';
import { testing } from '../engine/testing';
import type { GameState, School } from '../engine/types';
import { useGame } from '../store/GameProvider';
import { canBuzz } from '../ui/haptics';
import { Icon } from '../ui/Icon';
import { OUTFIT_ICON, SPELL_ICON } from '../ui/icons';
import { LoadingScreen } from '../ui/LoadingScreen';
import { Art, Book, Button, page } from '../ui/kit';
import { colors, deep, deeper, fonts, grad, INK, onPaper, paper, shade, type } from '../ui/theme';
import { isForged, titled } from '../engine/stairgifts';
import { GameCanvas } from '../world/GameCanvas';
import type { Look } from '../world/scene';
import { ShowcaseRuntime } from '../world/showcase';

const NATIVE = Platform.OS !== 'web';

function lookOf(state: GameState): Look {
  const { staff, outfit } = state.hero.loadout;
  return { robe: robeColorOf(state.hero), appearance: seenAs(state.hero), orb: ELEMENT_COLOR[STAFFS[staff].element], teams: ['#3f7fe0', '#d8433a'], weapon: staff, resonance: resonanceOf(state.hero), forged: isForged(state.hero, staff), enchant: glowOf(state.hero), flies: OUTFITS[outfit].flies ? outfit : undefined };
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
          <LoadingScreen kicker="Mage for hire" note={boot.note} progress={boot.k} />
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
  const panelWidth = Math.min(410, Math.max(340, width * 0.45));
  const logo = Math.min(352, width - insets.left - insets.right - panelWidth - 40);

  // The panel and the name slide in as the screen opens (once the loading screen is lifting, when the game has just started).
  useEffect(() => {
    if (!held) Animated.timing(enter, { toValue: 1, duration: 550, delay: 150, useNativeDriver: NATIVE }).start();
  }, [enter, held]);

  // The town's song: it goes straight on into Magacia. (Nothing's played till it's known how loud they like it.)
  const playing = focused && !held;
  useEffect(() => {
    let here = playing;
    if (playing) void loadSoundSettings().finally(() => here && setMusic('town'));
    return () => void (here = false);
  }, [playing]);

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
  const kept = saves.some((s) => s);
  const wins = hero ? Object.values(hero.completed).reduce((n, k) => n + k, 0) : 0;

  return (
    <View style={styles.fill}>
      {focused && <GameCanvas key={`${look.robe}-${look.orb}-${look.weapon}-${JSON.stringify(look.appearance)}`} runtime={runtime} look={look} backdrop shift={0.16} onLoad={onLoad} onReady={ready} />}
      <Animated.View pointerEvents="none" style={[styles.curtain, { opacity: curtain }]} />

      {/* The name, top left, over the sky. */}
      <Animated.View pointerEvents="none" accessible accessibilityLabel="LegendsTale. Mage for hire" style={[styles.logo, { top: insets.top + 8, left: insets.left + 16, width: logo }, drop]}>
        <Art of="logo" w={logo} h={(logo * 170) / 352} />
        <Text style={[styles.tagline, logo < 310 && { fontSize: 13 }]} numberOfLines={1}>Mage for hire · Wars fought · Fees negotiable</Text>
      </Animated.View>

      {/* The panel, on the right. */}
      <PadLayer on={focused && !held}>
      <Animated.View style={[styles.panel, { width: panelWidth, top: insets.top + 14, bottom: insets.bottom + 14, right: insets.right + 18 }, slide]}>
        <Book
          style={{ flex: 1 }}
          title={credits ? 'Credits' : kept ? undefined : 'A new mage in Magacia'}
          tabs={
            !credits && kept ? (
              <View style={styles.mages}>
                {saves.map((s, i) => (
                  <MageTab key={i} mage={s} on={i === slot} onPress={() => i !== slot && choose(i)} />
                ))}
              </View>
            ) : null
          }>
        <ScrollView key={credits ? 'credits' : 'mage'} contentContainerStyle={styles.panelBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {credits ? (
            <Credits onBack={() => setCredits(false)} />
          ) : hero ? (
            <>
              <View style={styles.welcome}>
                <Icon name={OUTFIT_ICON(outfitSeen(hero).id)} size={64} />
                <View style={{ flex: 1 }}>
                  <Text style={page.over}>WELCOME BACK</Text>
                  <Text style={styles.heroName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                    {titled(hero)}
                  </Text>
                  <Text style={[styles.heroRank, { color: onPaper(SCHOOLS[hero.school].color) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {RANKS[rankOf(hero.renown)].name} of the {SCHOOLS[hero.school].name}
                  </Text>
                </View>
              </View>
              <View style={styles.stats}>
                <Stat label="Level" value={hero.level} />
                <Stat label="Gold" value={hero.gold} tint={paper.gold} />
                <Stat label="Foes felled" value={hero.kills} />
                <Stat label="Contracts" value={wins} />
              </View>
              <BigButton label="Continue" onPress={() => router.push('/play')} />
              <Pressable onPress={() => dispatch({ type: 'testing', on: !testing(hero) })} accessibilityRole="switch" accessibilityState={{ checked: testing(hero) }} accessibilityLabel="Testing: everything unlocked" style={[page.card, styles.testing, testing(hero) && page.cardOn]}>
                <Icon name="testing" size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={page.name}>Testing: {testing(hero) ? 'On' : 'Off'}</Text>
                  <Text style={page.soft}>{testing(hero) ? 'Every weapon, form, spell, pet and contract is yours to try. Turn it off to go back to your own.' : 'Try every weapon, form, spell, pet and contract, free. Your own gear and pets are kept safe.'}</Text>
                </View>
              </Pressable>
              {hero.kept && (
                <Pressable onPress={() => dispatch({ type: 'testingOwn', own: !hero.kept!.own })} accessibilityRole="switch" accessibilityState={{ checked: !hero.kept.own }} accessibilityLabel="Full strength" style={[page.card, styles.testing, !hero.kept.own && page.cardOn]}>
                  <Icon name="kingsmark" size={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={page.name}>Full strength: {hero.kept.own ? 'Off' : 'On'}</Text>
                    <Text style={page.soft}>{hero.kept.own ? `You’re testing at your own level, ${hero.level}.` : `You fight like a level ${MAX_LEVEL} mage who’s won the whole King’s Stair.`}</Text>
                  </View>
                </Pressable>
              )}
            </>
          ) : (
            <>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your mage’s name"
                placeholderTextColor="rgba(109,76,42,0.65)"
                selectionColor={paper.head}
                style={styles.input}
                maxLength={20}
                returnKeyType="done"
                onSubmitEditing={begin}
              />
              <Text style={page.over}>CHOOSE YOUR SCHOOL</Text>
              <View style={styles.schools}>
                {(Object.keys(SCHOOLS) as School[]).map((id) => {
                  const s = SCHOOLS[id];
                  const on = school === id;
                  return (
                    <Pressable key={id} onPress={() => pick(id)} style={[page.card, styles.school, on && [styles.schoolOn, grad(deep(s.color), deep(s.color), deeper(s.color))]]} accessibilityRole="button" accessibilityLabel={`${s.name}. ${s.description}`} accessibilityState={{ selected: on }}>
                      <Icon name={SPELL_ICON(s.spell)} size={46} />
                      <Text style={[styles.schoolName, { color: on ? '#ffffff' : onPaper(s.color) }]}>{s.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View>
                <Text style={[page.body, { textAlign: 'center' }]}>{SCHOOLS[school].description.split('. ')[0]}.</Text>
                <Text style={[page.soft, { textAlign: 'center' }]}>
                  <Text style={{ fontFamily: fonts.heavy, color: onPaper(SCHOOLS[school].color) }}>{SPELLS[SCHOOLS[school].spell].name}:</Text> {SPELLS[SCHOOLS[school].spell].description}
                </Text>
              </View>
              <BigButton label="Begin" onPress={begin} />
            </>
          )}
          {!credits && <SettingsRow onCredits={() => setCredits(true)} />}
          {!credits && hero ? (
            <Pressable onPress={retire} accessibilityRole="button" style={styles.textButton}>
              <Text style={[styles.textButtonLabel, retiring && { color: paper.bad }]}>{retiring ? 'Tap again to retire this mage for good' : 'Retire this mage'}</Text>
            </Pressable>
          ) : null}
        </ScrollView>
        </Book>
      </Animated.View>
      </PadLayer>
    </View>
  );
}

/** One of the mages kept here, to be played; or room for another. */
function MageTab({ mage, on, onPress }: { mage: GameState | null; on: boolean; onPress: () => void }) {
  const hero = mage?.hero;
  return (
    <Pressable
      ring={11}
      onPress={() => {
        playSfx('tap');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={hero ? `Play ${hero.name}, level ${hero.level}` : 'New mage'}
      style={[styles.mage, on && styles.mageOn]}
    >
      {hero ? <Icon name={SPELL_ICON(SCHOOLS[hero.school].spell)} size={24} /> : <Text style={[styles.magePlus, on && { color: paper.gold }]}>+</Text>}
      <View style={{ flexShrink: 1 }}>
        <Text style={[styles.mageName, on && { color: paper.text }]} numberOfLines={1}>
          {hero ? hero.name : 'New'}
        </Text>
        {hero && <Text style={[styles.mageLevel, on && { color: paper.soft }]} numberOfLines={1}>Lv {hero.level}</Text>}
      </View>
    </Pressable>
  );
}

/** The settings under the panel: sound and music, each on or off, where the fighting buttons go (all kept on the device), and the credits. Says so if
    this copy of the app was built before sound. */
function SettingsRow({ onCredits }: { onCredits: () => void }) {
  const s = useSoundSettings();
  const layout = useButtonLayout();
  return (
    <View style={styles.settings}>
      {soundAvailable() ? (
        <>
          <Setting name="Sound" on={s.sfx > 0} onPress={() => setSoundSettings({ sfx: s.sfx > 0 ? 0 : 1 })} />
          <Setting name="Music" on={s.music > 0} onPress={() => setSoundSettings({ music: s.music > 0 ? 0 : 0.75 })} />
          {canBuzz() && <Setting name="Vibration" on={s.buzz > 0} onPress={() => setSoundSettings({ buzz: s.buzz > 0 ? 0 : 1 })} />}
        </>
      ) : (
        <Text style={page.soft}>Sound arrives with the next app build</Text>
      )}
      <Pressable
        onPress={() => {
          playSfx('tap');
          setButtonLayout(layout === 'ring' ? 'standard' : 'ring');
        }}
        accessibilityRole="button"
        accessibilityLabel={layout === 'ring' ? 'Buttons: all on the ring' : 'Buttons: standard'}
        hitSlop={5}
        style={styles.setting}
      >
        <Text style={styles.settingText}>Buttons: {layout === 'ring' ? 'Ring' : 'Standard'}</Text>
      </Pressable>
      <Pressable onPress={onCredits} accessibilityRole="button" hitSlop={5} style={styles.setting}>
        <Text style={styles.settingText}>Credits</Text>
      </Pressable>
    </View>
  );
}
const Setting = ({ name, on, onPress }: { name: string; on: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={`${name}: ${on ? 'On' : 'Off'}`} hitSlop={5} style={styles.setting}>
    <View style={[styles.lamp, on && styles.lampOn]} />
    <Text style={[styles.settingText, !on && { color: paper.soft }]}>{name}: {on ? 'On' : 'Off'}</Text>
  </Pressable>
);

/** Who made the art and sound the game is built from (every third-party asset belongs here, as well as in the
    CREDITS.md files and the README). */
const CREDITS: { what: string; who: string; license?: string }[] = [
  { what: 'Characters', who: 'KayKit Character Packs: Adventurers and Skeletons, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Nation armies', who: 'Paladin, Black Knight and Orc Brute from KayKit Mystery Monthly; Ranger, Rogue, Skeleton Rogue and Necromancer from the KayKit Character Packs, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Forms', who: 'Ninja, Vampire, Witch, Tiefling, Cleric, Plant Warrior, Avian, Toy Soldier, Werewolf, Superhero, Lorekeeper, Hoarder, Magical Girl, Caveman, Monstrosity, Marksman, Paladin, Black Knight and Orc Brute from KayKit Mystery Monthly, everyone in KayKit Adventurers 2.0 and KayKit Skeletons 1.1, a lot of them mixed together, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Battlefields', who: 'KayKit Medieval Hexagon Pack, Forest Nature Pack, Dungeon Remastered and Halloween Bits, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Animations', who: 'KayKit Character Animations, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Animals', who: 'The cats, horses, sheep, hares, frogs and birds of every map: made for this game with Meshy AI (meshy.ai) and finished in Blender', license: 'Original' },
  { what: 'The King’s Stair', who: 'Ten of the people on it, the nurse, the stove, the toad and the rest: made for this game with Meshy AI (meshy.ai) and finished in Blender', license: 'Original' },
  { what: 'Great summons', who: 'The colossus, storm drake, water wyrm, archer of light, phoenix, winged judge, reaper, snowman, snow wolf, yeti, mammoth and Krampus: made for this game with Meshy AI (meshy.ai) and finished in Blender', license: 'Original' },
  { what: 'Icons', who: 'Glyphs from game-icons.net, by Lorc, Delapouite and the other contributors (set in the game\'s badges)', license: 'CC BY 3.0' },
  { what: 'Typefaces', who: 'Sansita by The Sansita Project Authors (Omnibus-Type) and Nunito by The Nunito Project Authors. Changed: cut down to the letters the game uses.', license: 'SIL Open Font License 1.1' },
  { what: 'Weapons', who: 'KayKit Fantasy Weapons Bits, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Spell effects', who: 'Particle Pack by Kenney (kenney.nl)', license: 'CC0 1.0' },
  { what: 'Fire and blast effects', who: '"FlameBlast" and "Fire" sprite sheets from Babylon.js Assets by the Babylon.js team (github.com/BabylonJS/Assets). Changed: turned to greyscale and resized.', license: 'CC BY 4.0 (creativecommons.org/licenses/by/4.0)' },
  { what: 'Hit and explosion animations', who: '"Hit Animation" and "2D Explosion Animations #2" by Sinestesia (OpenGameArt)', license: 'CC0 1.0' },
  { what: 'Slash effects', who: '"Slash Effect Collection" by MetaShinryu (OpenGameArt)', license: 'CC0 1.0' },
  { what: 'Sound effects', who: 'SFX Kit by Wyzowl', license: 'CC0 1.0' },
  { what: 'Great spells, heard', who: 'Mixed for the game from recordings on OpenGameArt by rubberduck, artisticdude, StarNinjas, NenadSimic, Joth, EZduzziteh, WuxiaScrub, qubodup and Zodik', license: 'CC0 1.0' },
  { what: 'Music', who: '"Battle Theme A" and "Town Theme RPG" by cynicmusic (cynicmusic.com, pixelsphere.org); "The Final Battle" by skrjablin; "Determined Pursuit" by Emma_MA; "Final Stand" by Centurion_of_war; "Lament for a Warrior’s Soul" by RandomMind; "Epic Endgame Cinematic" by cynicmusic; "Deliberate Concealment" by Ivan Stanton (northivanastan). From OpenGameArt.', license: 'CC0 1.0' },
  { what: 'Spell sounds', who: 'Made for the game' },
];

function Credits({ onBack }: { onBack: () => void }) {
  return (
    <>
      <Text style={page.body}>LegendsTale is built with art and sound shared freely by these creators. Thank you!</Text>
      {CREDITS.map((c) => (
        <View key={c.what} style={page.card}>
          <Text style={[page.name, { color: paper.head }]}>{c.what}</Text>
          <Text style={page.body}>{c.who}</Text>
          {c.license ? <Text style={page.link}>{c.license}</Text> : null}
        </View>
      ))}
      <BigButton label="Back" onPress={onBack} />
    </>
  );
}

function Stat({ label, value, tint }: { label: string; value: number; tint?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, tint ? { color: tint } : null]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{value.toLocaleString('en-US')}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/** The one that gets you going. */
function BigButton({ label, onPress }: { label: string; onPress: () => void }) {
  const press = () => {
    playSfx('open');
    onPress();
  };
  return <Button wide first back={label === 'Back'} label={label} kind="primary" size={50} onPress={press} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  curtain: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.bg },
  logo: { position: 'absolute', alignItems: 'center' },
  tagline: { ...type.body, ...shade, fontFamily: fonts.slant, color: colors.text, fontSize: 14.5, lineHeight: 19, textAlign: 'center' },
  panel: { position: 'absolute' },
  panelBody: { padding: 12, paddingTop: 11, gap: 8, flexGrow: 1, justifyContent: 'center' },
  // (The mages stand up out of the top of the page, as a book's tabs do.)
  mages: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, paddingHorizontal: 8, marginBottom: -6, zIndex: 1 },
  mage: { flex: 1, flexDirection: 'row', height: 44, gap: 3, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 12, borderTopRightRadius: 12, borderWidth: 2, borderBottomWidth: 0, borderColor: INK, paddingHorizontal: 3, backgroundColor: '#5a47bc' },
  mageOn: { height: 49, backgroundColor: '#f1dfb4' },
  magePlus: { fontFamily: fonts.title, color: colors.trim, fontSize: 24, lineHeight: 28 },
  mageName: { fontFamily: fonts.title, color: colors.text, fontSize: 14, lineHeight: 17 },
  mageLevel: { ...type.small, fontFamily: fonts.heavy, color: colors.muted, fontSize: 11, lineHeight: 13 },
  input: { backgroundColor: paper.card, borderColor: INK, borderWidth: 2, color: paper.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, minHeight: 44, fontFamily: fonts.title, fontSize: 18 },
  schools: { flexDirection: 'row', gap: 7 },
  school: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 5, paddingHorizontal: 5, borderWidth: 2.5 },
  schoolOn: { borderColor: INK },
  schoolName: { ...type.name, fontSize: 14.5, lineHeight: 17, textAlign: 'center' },
  welcome: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroName: { fontFamily: fonts.title, color: paper.head, fontSize: 28, lineHeight: 33 },
  heroRank: { ...type.name, fontSize: 14, lineHeight: 18 },
  stats: { flexDirection: 'row', gap: 6 },
  stat: { flex: 1, backgroundColor: 'rgba(255,250,232,0.86)', borderWidth: 1.5, borderColor: paper.edge, borderRadius: 10, paddingVertical: 4, paddingHorizontal: 3, alignItems: 'center' },
  statValue: { fontFamily: fonts.title, color: paper.text, fontSize: 18, lineHeight: 22 },
  statLabel: { ...type.small, fontSize: 11, lineHeight: 13.5, color: paper.soft, textAlign: 'center' },
  textButton: { alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 12 },
  textButtonLabel: { ...type.body, color: paper.soft, textDecorationLine: 'underline' },
  testing: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 5 },
  settings: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  setting: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: paper.card, borderWidth: 1.5, borderColor: paper.line, borderRadius: 17, paddingHorizontal: 12 },
  settingText: { fontFamily: fonts.heavy, fontSize: 12.5, lineHeight: 17, color: paper.text },
  lamp: { width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: INK, backgroundColor: '#b7a27c' },
  lampOn: { backgroundColor: '#3fd45c' },
});
