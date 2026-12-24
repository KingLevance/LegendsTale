import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { newGame } from '../game';
import { clearSave, loadAll, playSlot, saveGame, SLOTS, whoseTurn } from '../save';
import { serialize } from '../saveFormat';

jest.mock('@react-native-async-storage/async-storage', () => {
  const kept = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: async (k: string) => kept.get(k) ?? null,
      setItem: async (k: string, v: string) => void kept.set(k, v),
      removeItem: async (k: string) => void kept.delete(k),
      clear: async () => kept.clear(),
    },
  };
});

const mage = (name: string) => newGame(5, name, 'fire');
const names = (saves: Awaited<ReturnType<typeof loadAll>>['saves']) => saves.map((s) => s?.hero.name ?? null);

describe('the mages kept on the device', () => {
  beforeEach(() => AsyncStorage.clear());

  it('finds whoever was kept before there was room for more than one', async () => {
    await AsyncStorage.setItem('legendstale.save', serialize(mage('Aria')));
    const { saves, slot } = await loadAll();
    expect(names(saves)).toEqual(['Aria', ...Array(SLOTS - 1).fill(null)]);
    expect(slot).toBe(0);
  });

  it('keeps each apart from the others, and remembers who was played last', async () => {
    await saveGame(0, mage('Aria'));
    await saveGame(2, mage('Bram'));
    await playSlot(2);
    let all = await loadAll();
    expect(names(all.saves)).toEqual(['Aria', null, 'Bram', null]);
    expect(all.slot).toBe(2);
    // Retiring one leaves the other be.
    await clearSave(2);
    all = await loadAll();
    expect(names(all.saves)).toEqual(['Aria', null, null, null]);
    expect(all.slot).toBe(0);
  });

  it('goes to somebody who is there', () => {
    const a = mage('Aria');
    expect(whoseTurn([null, a, null, null], '3')).toBe(1);
    expect(whoseTurn([null, null, null, null], null)).toBe(0);
    expect(whoseTurn([a, a, null, null], 'nonsense')).toBe(0);
  });
});
