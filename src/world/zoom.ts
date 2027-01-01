/* How far behind you the camera stands. To begin with that's by who you are and where: the new bodies are slighter than the old,
   with a smaller head and no hat to speak of, and from as far off as the old ones were seen from they were lost in all that floor.
   In a fight it's a little further back, to see who's coming. Once you've moved it yourself it stays where you put it, wherever
   you go next: it's only held here, and kept on the device by ui/zoom.ts. */
import { CAMERA_DISTANCE, CAMERA_FARTHEST, CAMERA_NEAREST } from './input';
import { isTrying } from './newlook';

const CLOSE = 4.1;
const CLOSE_FIGHT = 5;
/** ...and how far over you it looks down from: as near as that, any higher and your feet are off the bottom of the picture. */
const LOW = 0.16;
const LOW_FIGHT = 0.22;

export const zoom: { chosen: number | null; keep: ((d: number) => void) | null } = { chosen: null, keep: null };

const usual = (fight: boolean) => (isTrying() ? (fight ? CLOSE_FIGHT : CLOSE) : CAMERA_DISTANCE);

/** Where it stands as you come in. */
export const standsAt = (fight: boolean) => zoom.chosen ?? usual(fight);

/** ...and how it's tilted (null: as it was). */
export const tilts = (fight: boolean) => (isTrying() ? (fight ? LOW_FIGHT : LOW) : null);

/** You've moved it. */
export function choose(d: number) {
  if (!Number.isFinite(d)) return;
  zoom.chosen = Math.min(CAMERA_FARTHEST, Math.max(CAMERA_NEAREST, d));
  zoom.keep?.(zoom.chosen);
}

/** The three distances a controller's stick goes round: the usual one, further out, and closer in. */
export const steps = () => (isTrying() ? [CLOSE_FIGHT, 8.5, 4] : [CAMERA_DISTANCE, 12.5, 5.6]);
