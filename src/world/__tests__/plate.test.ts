import { describe, expect, it } from '@jest/globals';
import { NATIONS } from '../../engine/content';
import { BADGE, BAR, layOut, LETTER, placed } from '../plate';
import { BADGES, GLYPHS, SHEET, TILE } from '../plateAtlas';

const HALF = 1;
const ASPECT = 874 / 402;
const at = (x: number, y: number, z: number, big = 1, floor = 62) => placed(x, y, z, HALF, ASPECT, { wide: 130, tall: 48 }, big, floor);

describe('the plate over an enemy’s head', () => {
  it('has their name over the bar, and what beats them under it', () => {
    const p = layOut('Drakmoor Champion', 'fire', false, false);
    const bar = p.squares.find((s) => s.is === BAR)!;
    const letters = p.squares.filter((s) => s.is === LETTER);
    expect(letters).toHaveLength('DrakmoorChampion'.length + 'weakto'.length);
    const marks = p.squares.filter((s) => s.is === BADGE).map((s) => BADGES[Math.round((s.at[0] * SHEET) / TILE)]);
    expect(marks.sort()).toEqual(['arcane', 'fire', 'shadow']);
    for (const s of p.squares) {
      expect(s.y + s.h).toBeLessThanOrEqual(p.tall + 4);
      expect(Math.abs(s.x + s.w / 2)).toBeLessThanOrEqual(p.wide / 2 + 1);
    }
    expect(bar.y).toBeGreaterThan(10);
  });

  it('is only a name and a bar for somebody made of nothing in particular', () => {
    const p = layOut('Bone Warlord', undefined, false, true);
    expect(p.squares.some((s) => s.is === BADGE)).toBe(false);
    expect(p.tall).toBeLessThan(30);
  });

  it('has room for the longest names there are, and every letter in them', () => {
    for (const name of ['Bartholomew Quillon the Elder', 'Somebody he knew', ...Object.values(NATIONS).map((n) => `${n.name} Champion`)]) {
      expect(layOut(name, 'storm', true, false).squares.length).toBeLessThanOrEqual(48);
      for (const c of name.replace(/ /g, '')) expect(GLYPHS[c]).toBeDefined();
    }
  });

  it('is over their head; as big to read far off, near enough; and gone when they’re out of sight', () => {
    const [near, far] = [at(0, 0.5, 6)!, at(0, 0.5, 40)!];
    expect(near.y).toBeCloseTo((0.5 * 2) / 6);
    expect(far.k / near.k).toBeGreaterThan(0.7);
    expect(at(0, 0, -5)).toBeNull();
    expect(at(40, 0, 10)).toBeNull();
  });

  it('stays on the screen, and clear of the score, however tall they are and however near', () => {
    const p = at(0, 9, 4)!;
    expect(p.y + 48 * p.k).toBeLessThanOrEqual(HALF * (1 - 62 / 201) + 1e-6);
    expect(at(0, 9, 4, 1, 158)!.y).toBeLessThan(p.y);
    const side = at(8.6, 0, 8)!;
    expect(side.x + 65 * side.k).toBeLessThanOrEqual(HALF * ASPECT);
  });
});
