import { afterEach, describe, expect, it } from '@jest/globals';
import { newGame } from '../../engine/game';
import { CAMERA_DISTANCE } from '../input';
import { trying } from '../newlook';
import { WorldRuntime } from '../runtime';
import { zoom } from '../zoom';

const town = () => new WorldRuntime({ kind: 'hub' }, newGame(1, 'Aria', 'fire'), () => {}, () => {});
const fight = () => new WorldRuntime({ kind: 'battle', contract: 'border', seed: 5 }, newGame(1, 'Aria', 'fire'), () => {}, () => {});
const stood = (r: WorldRuntime) => {
  r.stand();
  return r.input.camDistance;
};

afterEach(() => {
  trying.look = 'off';
  zoom.chosen = zoom.keep = null;
});

describe('how far off the camera stands', () => {
  it('is as it was for the old look, and closer for the new', () => {
    expect(stood(town())).toBe(CAMERA_DISTANCE);
    trying.look = 'him';
    expect(stood(town())).toBeLessThan(stood(fight()));
    expect(stood(fight())).toBeLessThan(CAMERA_DISTANCE);
  });
  it('stays where you put it, from one place to the next, and is written down', () => {
    trying.look = 'her';
    const kept: number[] = [];
    zoom.keep = (d) => void kept.push(d);
    const r = town();
    r.stand();
    r.frame(1 / 30);
    expect(kept).toEqual([]);
    r.input.camDistance = 7.25;
    r.frame(1 / 30);
    r.frame(1 / 30);
    expect(kept).toEqual([7.25]);
    expect(stood(fight())).toBe(7.25);
  });
  it('takes no notice of a view nobody stood it at (the title screen has its own)', () => {
    const r = town();
    r.input.camDistance = 5.6;
    r.frame(1 / 30);
    expect(zoom.chosen).toBe(null);
  });
  it('takes no notice of where the wardrobe puts it', () => {
    const r = town();
    r.stand();
    r.pose(true);
    r.frame(1 / 30);
    r.pose(false);
    r.frame(1 / 30);
    expect(zoom.chosen).toBe(null);
    expect(r.input.camDistance).toBe(CAMERA_DISTANCE);
  });
});
