import { lerp, smoothstep, type Point } from './math';

const REST_PATH =
  'M0 0C36 0 62 2 84-1C103-3 109-13 101-23C91-34 80-46 78-70C75-118 46-149 0-149C-46-149-75-118-78-70C-80-46-91-34-101-23C-109-13-103-3-84-1C-62 2-36 0 0 0Z';
const POINT_COUNT = 56;
const FOOT_X = 101;
const FOOT_Y = -10;
const FOOT_REACH = 30;
const FOOT_SOFTNESS = 0.45;

export const BASE_STIFFNESS = 700;
const TOP_STIFFNESS = 120;

export interface RestPoint extends Point {
  readonly rise: number;
  readonly angle: number;
  readonly footWeight: number;
  readonly footSide: number;
  readonly stiffness: number;
}

export interface RestShape {
  readonly points: readonly RestPoint[];
  readonly center: Point;
  readonly height: number;
  readonly halfWidth: number;
  readonly narrowestGap: number;
}

function samplePath(): Point[] {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', REST_PATH);
  const length = path.getTotalLength();
  return Array.from({ length: POINT_COUNT }, (_, index) => {
    const { x, y } = path.getPointAtLength((length * index) / POINT_COUNT);
    return { x, y };
  });
}

function narrowestGapOf(points: readonly Point[]): number {
  let narrowest = Infinity;
  for (const first of points) {
    for (const second of points) {
      if (second === first) break;
      narrowest = Math.min(narrowest, Math.hypot(first.x - second.x, first.y - second.y));
    }
  }
  return narrowest;
}

function createRestShape(): RestShape {
  const samples = samplePath();
  const height = -Math.min(...samples.map(({ y }) => y));
  const center = {
    x: samples.reduce((sum, { x }) => sum + x, 0) / samples.length,
    y: samples.reduce((sum, { y }) => sum + y, 0) / samples.length,
  };
  const points = samples.map(({ x, y }): RestPoint => {
    const footSide = x < 0 ? -1 : 1;
    const footDistance = Math.hypot(x - footSide * FOOT_X, y - FOOT_Y);
    const footWeight = Math.exp(-((footDistance / FOOT_REACH) ** 2));
    const planted = lerp(BASE_STIFFNESS, TOP_STIFFNESS, smoothstep(-y / height));
    return {
      x,
      y,
      rise: -y / height,
      angle: Math.atan2(y - center.y, x - center.x),
      footWeight,
      footSide,
      stiffness: planted * (1 - FOOT_SOFTNESS * footWeight),
    };
  });
  return {
    points,
    center,
    height,
    halfWidth: Math.max(...samples.map(({ x }) => x)),
    narrowestGap: narrowestGapOf(samples),
  };
}

let shared: RestShape | undefined;

export const getRestShape = (): RestShape => (shared ??= createRestShape());
