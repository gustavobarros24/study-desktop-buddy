import { clamp, lerp, TAU, type Point } from './math';
import type { Affine, BodyNode } from './softBody';

export const fixed = (value: number): string => value.toFixed(2);

export const matrix = ({ a, b, c, d, e, f }: Affine): string =>
  `matrix(${a.toFixed(4)} ${b.toFixed(4)} ${c.toFixed(4)} ${d.toFixed(4)} ${fixed(e)} ${fixed(f)})`;

export function closedCurve(points: readonly Point[]): string {
  const [first] = points;
  let before = points.at(-1);
  let start = first;
  if (!first || !before || !start) return '';
  let d = `M${fixed(first.x)} ${fixed(first.y)}`;
  for (const [index] of points.entries()) {
    const end = points[(index + 1) % points.length] ?? first;
    const after = points[(index + 2) % points.length] ?? first;
    d += `C${fixed(start.x + (end.x - before.x) / 6)} ${fixed(start.y + (end.y - before.y) / 6)} ${fixed(end.x - (after.x - start.x) / 6)} ${fixed(end.y - (after.y - start.y) / 6)} ${fixed(end.x)} ${fixed(end.y)}`;
    before = start;
    start = end;
  }
  return `${d}Z`;
}

const wrapAngle = (angle: number): number => ((angle % TAU) + TAU) % TAU;

export function selectArc(
  nodes: readonly BodyNode[],
  fromAngle: number,
  toAngle: number,
): readonly BodyNode[] {
  const span = wrapAngle(toAngle - fromAngle);
  const progressOf = ({ rest }: BodyNode): number => wrapAngle(rest.angle - fromAngle) / span;
  return nodes
    .filter((node) => progressOf(node) <= 1)
    .sort((first, second) => progressOf(first) - progressOf(second));
}

export function ribbon(arc: readonly BodyNode[], inset: number, thickness: number): string {
  const outer: Point[] = [];
  const inner: Point[] = [];
  for (const [index, { contour }] of arc.entries()) {
    const taper = Math.sin((Math.PI * (index + 0.5)) / arc.length) ** 0.55;
    const half = (thickness / 2) * taper;
    outer.push({
      x: contour.x - contour.nx * (inset - half),
      y: contour.y - contour.ny * (inset - half),
    });
    inner.push({
      x: contour.x - contour.nx * (inset + half),
      y: contour.y - contour.ny * (inset + half),
    });
  }
  return closedCurve([...outer, ...inner.reverse()]);
}

export function superellipsePoint(
  parameter: number,
  halfWidth: number,
  halfHeight: number,
  exponent: number,
): Point {
  const cos = Math.cos(parameter);
  const sin = Math.sin(parameter);
  return {
    x: halfWidth * Math.sign(cos) * Math.abs(cos) ** (2 / exponent),
    y: halfHeight * Math.sign(sin) * Math.abs(sin) ** (2 / exponent),
  };
}

export function eyeShape(
  halfWidth: number,
  halfHeight: number,
  lid: number,
  slope: number,
): string {
  const inset = 3;
  const segments = 32;
  const width = Math.max(1, halfWidth - inset);
  const height = Math.max(0.4, halfHeight - inset);
  const level = -height - Math.abs(slope) * width + lid * 2 * height;
  let d = '';
  for (let index = 0; index < segments; index += 1) {
    const { x, y } = superellipsePoint((TAU * index) / segments, width, height, 2.5);
    d += `${index ? 'L' : 'M'}${fixed(x)} ${fixed(clamp(level + x * slope, y, height))}`;
  }
  return `${d}Z`;
}

export const closedEyeShape = (arc: number): string =>
  `M-10 ${fixed(arc * 0.5)}Q0 ${fixed(-arc * 1.5)} 10 ${fixed(arc * 0.5)}`;

export const mouthShape = (width: number, curve: number, open: number): string =>
  `M${fixed(-width)} 0Q0 ${fixed(curve * 2)} ${fixed(width)} 0Q0 ${fixed((curve + open) * 2)} ${fixed(-width)} 0Z`;

export function anchoredMatrix(
  affine: Affine,
  anchor: Point,
  follow: number,
  shift: Point,
): string {
  return matrix({
    a: lerp(1, affine.a, follow),
    b: lerp(0, affine.b, follow),
    c: lerp(0, affine.c, follow),
    d: lerp(1, affine.d, follow),
    e: affine.a * anchor.x + affine.c * anchor.y + affine.e + shift.x,
    f: affine.b * anchor.x + affine.d * anchor.y + affine.f + shift.y,
  });
}
