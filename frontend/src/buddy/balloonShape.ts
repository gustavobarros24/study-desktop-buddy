import { fixed, superellipsePoint } from '@/slime/contours';
import { clamp, lerp, TAU, type Point } from '@/slime/math';

const ROUND_EXPONENT = 4.6;
const BURST_EXPONENT = 2.7;
const TAIL_HALF_WIDTH = 10;
const TAIL_BEND = -9;
const OUTLINE_STEPS = 120;
const SPIKES = 14;
const SPIKE_REACH = 20;
const SPIKE_SAG = 0.3;
const BURST_INSET = 6;

function tailRoot(halfWidth: number, halfHeight: number, tail: Point, exponent: number): number {
  const leavesFromSide = Math.abs(tail.y) < halfHeight * 0.8;
  const x = leavesFromSide
    ? Math.sign(tail.x) * halfWidth
    : clamp(tail.x * 0.66, -halfWidth * 0.6, halfWidth * 0.6);
  const y = leavesFromSide
    ? clamp(tail.y * 0.6, -halfHeight * 0.4, halfHeight * 0.4)
    : Math.sign(tail.y) * halfHeight;
  const power = exponent / 2;
  return Math.atan2(
    Math.sign(y) * Math.abs(y / halfHeight) ** power,
    Math.sign(x) * Math.abs(x / halfWidth) ** power,
  );
}

export function roundBalloon(halfWidth: number, halfHeight: number, tail: Point): string {
  const pointAt = (parameter: number): Point =>
    superellipsePoint(parameter, halfWidth, halfHeight, ROUND_EXPONENT);
  const root = tailRoot(halfWidth, halfHeight, tail, ROUND_EXPONENT);
  const center = pointAt(root);
  const edgeOffset = (direction: number): number => {
    let offset = 0;
    let point = center;
    while (offset < 1 && Math.hypot(point.x - center.x, point.y - center.y) < TAIL_HALF_WIDTH) {
      offset += 0.01;
      point = pointAt(root + direction * offset);
    }
    return offset;
  };
  const start = root + edgeOffset(1);
  const sweep = TAU - edgeOffset(1) - edgeOffset(-1);
  let d = '';
  for (let step = 0; step <= OUTLINE_STEPS; step += 1) {
    const { x, y } = pointAt(start + (sweep * step) / OUTLINE_STEPS);
    d += `${step ? 'L' : 'M'}${fixed(x)} ${fixed(y)}`;
  }
  const first = pointAt(start);
  const last = pointAt(start + sweep);
  const length = Math.hypot(tail.x - center.x, tail.y - center.y) || 1;
  const curve = TAIL_BEND * (tail.x < center.x ? 1 : -1);
  const bendX = (-(tail.y - center.y) / length) * curve;
  const bendY = ((tail.x - center.x) / length) * curve;
  const control = (edge: Point): string =>
    `${fixed(lerp(edge.x, tail.x, 0.5) + bendX)} ${fixed(lerp(edge.y, tail.y, 0.5) + bendY)}`;
  return `${d}Q${control(last)} ${fixed(tail.x)} ${fixed(tail.y)}Q${control(first)} ${fixed(first.x)} ${fixed(first.y)}Z`;
}

export function burstBalloon(outerWidth: number, outerHeight: number, tail: Point): string {
  const halfWidth = outerWidth - BURST_INSET;
  const halfHeight = outerHeight - BURST_INSET;
  const root = tailRoot(halfWidth, halfHeight, tail, BURST_EXPONENT);
  const pointAt = (position: number): Point =>
    superellipsePoint(root + (TAU * position) / SPIKES, halfWidth, halfHeight, BURST_EXPONENT);
  let before = pointAt(-0.5);
  let d = `M${fixed(before.x)} ${fixed(before.y)}`;
  for (let spike = 0; spike < SPIKES; spike += 1) {
    const parameter = root + (TAU * spike) / SPIKES;
    const base = pointAt(spike);
    const normalX = Math.cos(parameter);
    const normalY = Math.sin(parameter) * 1.35;
    const reach =
      (SPIKE_REACH * (0.8 + 0.35 * Math.sin(spike * 2.4 + 1))) / Math.hypot(normalX, normalY);
    const tip = spike === 0 ? tail : { x: base.x + normalX * reach, y: base.y + normalY * reach };
    const valley = pointAt(spike + 0.5);
    const sag = spike === 0 ? 0 : SPIKE_SAG;
    const control = (edge: Point): string =>
      `${fixed((edge.x + tip.x) / 2 - (tip.x - base.x) * sag)} ${fixed((edge.y + tip.y) / 2 - (tip.y - base.y) * sag)}`;
    d += `Q${control(before)} ${fixed(tip.x)} ${fixed(tip.y)}Q${control(valley)} ${fixed(valley.x)} ${fixed(valley.y)}`;
    before = valley;
  }
  return `${d}Z`;
}
