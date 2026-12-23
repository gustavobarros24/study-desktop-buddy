import { SLIME_BODY_WIDTH } from '@/slime/geometry';
import { EMBLEM_LIMITS, type Emblem, type EmblemPlacement } from '@shared/settings';
import { clamp } from '../ui/numberRange';

export type Gesture = 'move' | 'resize' | 'rotate';

export interface Point {
  readonly x: number;
  readonly y: number;
}

const QUARTER_TURN = 90;
const SNAP_DEGREES = 3;

const roundTenth = (value: number): number => Math.round(value * 10) / 10;

export function emblemBox({ ratio, placement }: Emblem): { width: number; height: number } {
  const width = (SLIME_BODY_WIDTH * placement.size) / 100;
  return { width, height: width / ratio };
}

export const movePlacement = (
  placement: EmblemPlacement,
  deltaX: number,
  deltaY: number,
): EmblemPlacement => ({
  ...placement,
  x: roundTenth(clamp(placement.x + deltaX, EMBLEM_LIMITS.x)),
  y: roundTenth(clamp(placement.y + deltaY, EMBLEM_LIMITS.y)),
});

function resizePlacement(placement: EmblemPlacement, start: Point, end: Point): EmblemPlacement {
  const reach = (point: Point): number => Math.hypot(point.x - placement.x, point.y - placement.y);
  const size = Math.round((placement.size * reach(end)) / Math.max(reach(start), 1));
  return { ...placement, size: clamp(size, EMBLEM_LIMITS.size) };
}

function rotatePlacement(placement: EmblemPlacement, end: Point): EmblemPlacement {
  const angle = (Math.atan2(end.y - placement.y, end.x - placement.x) * 180) / Math.PI;
  const degrees = ((Math.round(angle + QUARTER_TURN) + 540) % 360) - 180;
  const quarter = Math.round(degrees / QUARTER_TURN) * QUARTER_TURN;
  return {
    ...placement,
    rotation: Math.abs(degrees - quarter) <= SNAP_DEGREES ? quarter : degrees,
  };
}

export function applyGesture(
  gesture: Gesture,
  placement: EmblemPlacement,
  start: Point,
  end: Point,
): EmblemPlacement {
  switch (gesture) {
    case 'move':
      return movePlacement(placement, end.x - start.x, end.y - start.y);
    case 'resize':
      return resizePlacement(placement, start, end);
    case 'rotate':
      return rotatePlacement(placement, end);
  }
}
