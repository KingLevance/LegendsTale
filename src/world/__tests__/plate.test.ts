import { describe, expect, it } from '@jest/globals';
import { NATIONS } from '../../engine/content';
import { layoutButtons } from '../../ui/buttons';
import { BADGE, BAR, EDGE, layEdge, layOut, LETTER, placed, POINT, sideOf } from '../plate';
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

describe('the bar at the edge of the screen, for a foe you can’t see', () => {
  it('is on the side they’re on, and doesn’t hop about while they’re right behind you', () => {
    expect(sideOf(-6, -2, 0)).toBe(-1);
    expect(sideOf(6, -2, -1)).toBe(1);
    expect(sideOf(0.2, -8, -1)).toBe(-1);
    expect(sideOf(-0.2, -8, 1)).toBe(1);
  });

  it('points that way, with their health and what they’re made of', () => {
    const [left, right] = [layEdge('earth', -1), layEdge('earth', 1)];
    expect(right.map((s) => s.is)).toEqual([POINT, BAR, BADGE]);
    expect(Math.sign(left[0].at[2])).toBe(-1);
    expect(Math.sign(right[0].at[2])).toBe(1);
    expect(layEdge(undefined, 1)).toHaveLength(2);
  });

  it('is clear of every button, on a phone with a notch and one without, either way they’re laid out', () => {
    for (const [w, h, inset, bottom] of [[874, 402, 62, 21], [667, 375, 0, 0], [844, 390, 47, 21], [852, 393, 59, 21], [812, 375, 50, 21], [932, 430, 59, 21]]) {
      const k = h / 402;
      const [top, foot] = [(EDGE.top - 4 - EDGE.point * 1.35) * k, (EDGE.top + EDGE.long + 3 + EDGE.badge) * k];
      const half = (EDGE.badge / 2) * k;
      for (const layout of ['standard', 'ring'] as const) {
        for (const b of layoutButtons(layout, w, h, { left: inset, right: inset, bottom })) {
          for (const x of [inset + EDGE.off * k, w - inset - EDGE.off * k]) {
            const [dx, dy] = [Math.max(0, Math.abs(b.x - x) - half), Math.max(0, top - b.y, b.y - foot)];
            expect(`${layout} ${w} ${b.id} ${Math.hypot(dx, dy) >= b.r}`).toBe(`${layout} ${w} ${b.id} true`);
          }
        }
      }
    }
  });
});
