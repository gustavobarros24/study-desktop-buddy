import type { Segment } from './timeline';

export interface CurveSize {
  readonly width: number;
  readonly height: number;
}

export interface Span extends Segment {
  readonly from: number;
  readonly to: number;
}

const CURVE_TOP = 12;

const INSET = 4;
const MIN_SEGMENT_WIDTH = 9;
const MAX_BEND = 15;
const BREAK_HEIGHT = 14;

export function layoutSpans(segments: readonly Segment[], width: number): Span[] {
  const usable = width - INSET * 2;
  const total = segments.reduce((sum, { minutes }) => sum + minutes, 0);
  const widths = segments.map(({ minutes }) =>
    Math.max(MIN_SEGMENT_WIDTH, (minutes / total) * usable),
  );
  const scale = usable / widths.reduce((sum, value) => sum + value, 0);
  let position = INSET;
  return segments.map((segment, index) => {
    const from = position;
    position += (widths[index] ?? 0) * scale;
    return { ...segment, from, to: position };
  });
}

export function traceCurve(spans: readonly Span[], base: number): string {
  const low = base - BREAK_HEIGHT;
  const studies = spans.filter(({ phase }) => phase === 'study');
  const humps = studies.map(({ from, to }, index) => {
    const bend = Math.min(MAX_BEND, (to - from) * 0.32);
    const start = index === 0 ? base : low;
    const end = index === studies.length - 1 ? base : low;
    return [
      `L${from} ${start}`,
      `C${from + bend * 0.7} ${start} ${from + bend * 0.3} ${CURVE_TOP} ${from + bend} ${CURVE_TOP}`,
      `L${to - bend} ${CURVE_TOP}`,
      `C${to - bend * 0.3} ${CURVE_TOP} ${to - bend * 0.7} ${end} ${to} ${end}`,
    ].join('');
  });
  return `M${INSET} ${base}${humps.join('')}`;
}
