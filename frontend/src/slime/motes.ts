import { fixed } from './contours';
import { TAU } from './math';

interface Mote {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly speed: number;
  readonly phase: number;
}

export const MOTES: readonly Mote[] = [
  { x: -60, y: -34, size: 5.5, speed: 0.21, phase: 0.4 },
  { x: 62, y: -44, size: 4.6, speed: 0.17, phase: 2.2 },
  { x: -50, y: -104, size: 3.4, speed: 0.26, phase: 4.1 },
  { x: 44, y: -22, size: 3.8, speed: 0.23, phase: 5.3 },
  { x: 14, y: -128, size: 3.6, speed: 0.19, phase: 1.3 },
  { x: 48, y: -108, size: 2.8, speed: 0.29, phase: 3.2 },
];

export function paintMote(element: Element, mote: Mote, clock: number, glow: number): void {
  const angle = clock * mote.speed * TAU * 0.5 + mote.phase;
  const twinkle = 0.55 + 0.45 * Math.sin(clock * mote.speed * 9 + mote.phase * 3);
  const x = mote.x + Math.cos(angle) * 9;
  const y = mote.y + Math.sin(angle * 1.3) * 7;
  const size = mote.size * (0.75 + twinkle * 0.45);
  element.setAttribute('transform', `translate(${fixed(x)} ${fixed(y)}) scale(${fixed(size)})`);
  element.setAttribute('opacity', fixed((0.3 + twinkle * 0.7) * glow));
}
