import { clamp, lerp, smoothstep, type Point } from './math';
import { getRestShape, type RestPoint, type RestShape } from './restShape';

const GRIP_NEAR = 950;
const GRIP_FAR = 100;
const GRIP_REACH = 1.15;
const DAMPING = 0.23;
const COHESION = 3600;
const VISCOSITY = 22;
const PRESSURE = 7000;
const STRETCH = 0.2;
const STRETCH_SPEED = 1400;
const SAG = 1500;
const MAX_OFFSET = 44;
const MAX_STRAIN = 0.62;
const TIGHTEST_POSE = 0.6;
const IMPACT = 0.8;
const FLOOR_FRICTION = 0.985;

export interface BodyPose {
  readonly scaleX: number;
  readonly scaleY: number;
  readonly lean: number;
  readonly featureX: number;
  readonly featureY: number;
}

export interface Drive {
  readonly ax: number;
  readonly ay: number;
  readonly vx: number;
  readonly vy: number;
  readonly grip: number;
  readonly lift: number;
  readonly airborne: number;
  readonly liveliness: number;
}

export interface Affine {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}

export class BodyNode {
  before: BodyNode = this;
  after: BodyNode = this;
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  fx = 0;
  fy = 0;
  previousX: number;
  previousY: number;
  targetX: number;
  targetY: number;
  gripStiffness: number;
  readonly contour: { x: number; y: number; nx: number; ny: number };

  constructor(readonly rest: RestPoint) {
    this.x = this.previousX = this.targetX = rest.x;
    this.y = this.previousY = this.targetY = rest.y;
    this.gripStiffness = rest.stiffness;
    this.contour = { x: rest.x, y: rest.y, nx: 0, ny: 0 };
  }
}

function createRing(points: readonly RestPoint[]): BodyNode[] {
  const nodes = points.map((point) => new BodyNode(point));
  let previous = nodes.at(-1);
  for (const node of nodes) {
    if (previous) {
      node.before = previous;
      previous.after = node;
    }
    previous = node;
  }
  return nodes;
}

function signedArea(nodes: readonly BodyNode[]): number {
  let sum = 0;
  for (const { x, y, after } of nodes) sum += x * after.y - after.x * y;
  return sum / 2;
}

function invertSpread({ points, center }: RestShape): { xx: number; xy: number; yy: number } {
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (const point of points) {
    const x = point.x - center.x;
    const y = point.y - center.y;
    xx += x * x;
    xy += x * y;
    yy += y * y;
  }
  const determinant = xx * yy - xy * xy;
  return { xx: yy / determinant, xy: -xy / determinant, yy: xx / determinant };
}

export class SoftBody {
  readonly nodes: readonly BodyNode[];
  readonly height: number;
  readonly halfWidth: number;
  energy = 0;

  private readonly shape = getRestShape();
  private readonly restArea: number;
  private readonly winding: number;
  private readonly spread = invertSpread(this.shape);
  private readonly harmlessOffset = (MAX_STRAIN * this.shape.narrowestGap * TIGHTEST_POSE) / 2;
  private largestOffset = 0;

  constructor() {
    this.nodes = createRing(this.shape.points);
    this.height = this.shape.height;
    this.halfWidth = this.shape.halfWidth;
    this.restArea = signedArea(this.nodes);
    this.winding = Math.sign(this.restArea);
  }

  grabAt(x: number, y: number): void {
    const reach = this.height * GRIP_REACH;
    for (const node of this.nodes) {
      const distance = Math.hypot(node.rest.x - x, node.rest.y - y);
      node.gripStiffness = lerp(GRIP_NEAR, GRIP_FAR, smoothstep(distance / reach));
    }
  }

  kick({ x, y }: Point): void {
    for (const node of this.nodes) {
      node.vx += x * node.rest.rise;
      node.vy += y * node.rest.rise;
    }
  }

  land(speed: number): void {
    const impact = speed * IMPACT;
    for (const node of this.nodes) {
      const { x, rise } = node.rest;
      node.vy += impact * rise;
      node.vx += impact * 0.75 * (x / this.halfWidth) * (1 - rise * 0.6);
    }
  }

  step(dt: number, pose: BodyPose, drive: Drive): void {
    this.aim(pose, drive);
    this.applyForces(pose, drive);
    this.integrate(dt, drive.lift);
    if (this.largestOffset > this.harmlessOffset) this.limitStrain();
    let energy = 0;
    for (const node of this.nodes) {
      this.restOnFloor(node, drive.lift);
      energy += node.vx * node.vx + node.vy * node.vy;
    }
    this.energy = energy / this.nodes.length;
  }

  interpolate(alpha: number): void {
    for (const node of this.nodes) {
      node.contour.x = lerp(node.previousX, node.x, alpha);
      node.contour.y = lerp(node.previousY, node.y, alpha);
    }
    for (const { contour, before, after } of this.nodes) {
      const dx = after.contour.x - before.contour.x;
      const dy = after.contour.y - before.contour.y;
      const length = Math.hypot(dx, dy) || 1;
      contour.nx = (this.winding * dy) / length;
      contour.ny = (-this.winding * dx) / length;
    }
  }

  fitAffine(): Affine {
    const { center } = this.shape;
    const count = this.nodes.length;
    let meanX = 0;
    let meanY = 0;
    for (const { contour } of this.nodes) {
      meanX += contour.x / count;
      meanY += contour.y / count;
    }
    let pxx = 0;
    let pxy = 0;
    let pyx = 0;
    let pyy = 0;
    for (const { contour, rest } of this.nodes) {
      const rx = rest.x - center.x;
      const ry = rest.y - center.y;
      const px = contour.x - meanX;
      const py = contour.y - meanY;
      pxx += px * rx;
      pxy += px * ry;
      pyx += py * rx;
      pyy += py * ry;
    }
    const { xx, xy, yy } = this.spread;
    const a = pxx * xx + pxy * xy;
    const c = pxx * xy + pxy * yy;
    const b = pyx * xx + pyy * xy;
    const d = pyx * xy + pyy * yy;
    return {
      a,
      b,
      c,
      d,
      e: meanX - a * center.x - c * center.y,
      f: meanY - b * center.x - d * center.y,
    };
  }

  private aim(pose: BodyPose, { vx, vy, airborne, liveliness }: Drive): void {
    const { center } = this.shape;
    const speed = Math.hypot(vx, vy);
    const stretch = 1 + STRETCH * Math.tanh(speed / STRETCH_SPEED) * airborne * liveliness;
    const ux = speed > 1 ? vx / speed : 0;
    const uy = speed > 1 ? vy / speed : 1;
    for (const node of this.nodes) {
      const { rest } = node;
      const x =
        rest.x * pose.scaleX +
        pose.lean * rest.rise * rest.rise +
        rest.footWeight * rest.footSide * pose.featureX -
        center.x;
      const y = rest.y * pose.scaleY + rest.footWeight * pose.featureY - center.y;
      const along = (x * ux + y * uy) * stretch;
      const across = (-x * uy + y * ux) / stretch;
      node.targetX = center.x + along * ux - across * uy;
      node.targetY = center.y + along * uy + across * ux;
    }
  }

  private applyForces(pose: BodyPose, drive: Drive): void {
    const posedArea = this.restArea * pose.scaleX * pose.scaleY;
    const pressure =
      (this.winding * PRESSURE * (posedArea - signedArea(this.nodes))) / this.restArea;
    for (const node of this.nodes) {
      const { before, after } = node;
      const stiffness = lerp(node.rest.stiffness, node.gripStiffness, drive.grip);
      const damping = 2 * DAMPING * Math.sqrt(stiffness);
      const offsetX = node.x - node.targetX;
      const offsetY = node.y - node.targetY;
      const hardening =
        1 + (3 * (offsetX * offsetX + offsetY * offsetY)) / (MAX_OFFSET * MAX_OFFSET);
      const pullX = (before.x - before.targetX + after.x - after.targetX) / 2 - offsetX;
      const pullY = (before.y - before.targetY + after.y - after.targetY) / 2 - offsetY;
      const tangentX = after.x - before.x;
      const tangentY = after.y - before.y;
      const tangentLength = Math.hypot(tangentX, tangentY) || 1;
      const sag = drive.grip * SAG * (1 - clamp(stiffness / GRIP_NEAR, 0, 1)) * drive.liveliness;
      node.fx =
        -stiffness * hardening * offsetX -
        damping * node.vx +
        COHESION * pullX +
        VISCOSITY * ((before.vx + after.vx) / 2 - node.vx) -
        drive.ax +
        (pressure * tangentY) / tangentLength;
      node.fy =
        -stiffness * hardening * offsetY -
        damping * node.vy +
        COHESION * pullY +
        VISCOSITY * ((before.vy + after.vy) / 2 - node.vy) -
        drive.ay -
        (pressure * tangentX) / tangentLength +
        sag;
    }
  }

  private integrate(dt: number, floor: number): void {
    this.largestOffset = 0;
    for (const node of this.nodes) {
      node.previousX = node.x;
      node.previousY = node.y;
      node.vx += node.fx * dt;
      node.vy += node.fy * dt;
      node.x += node.vx * dt;
      node.y += node.vy * dt;
      this.limitOffset(node);
      this.restOnFloor(node, floor);
    }
  }

  private limitOffset(node: BodyNode): void {
    const offsetX = node.x - node.targetX;
    const offsetY = node.y - node.targetY;
    const distance = Math.hypot(offsetX, offsetY);
    this.largestOffset = Math.max(this.largestOffset, distance);
    if (distance <= MAX_OFFSET) return;
    const nx = offsetX / distance;
    const ny = offsetY / distance;
    node.x = node.targetX + nx * MAX_OFFSET;
    node.y = node.targetY + ny * MAX_OFFSET;
    const outward = node.vx * nx + node.vy * ny;
    if (outward <= 0) return;
    node.vx -= outward * nx;
    node.vy -= outward * ny;
  }

  private restOnFloor(node: BodyNode, floor: number): void {
    if (node.y <= floor) return;
    node.y = floor;
    node.vy = Math.min(0, node.vy);
    node.vx *= FLOOR_FRICTION;
  }

  private worstStrain(): number {
    let worst = 0;
    for (const first of this.nodes) {
      const offsetX = first.x - first.targetX;
      const offsetY = first.y - first.targetY;
      for (const second of this.nodes) {
        if (second === first) break;
        const strainX = offsetX - second.x + second.targetX;
        const strainY = offsetY - second.y + second.targetY;
        const spanX = first.targetX - second.targetX;
        const spanY = first.targetY - second.targetY;
        const strain = (strainX * strainX + strainY * strainY) / (spanX * spanX + spanY * spanY);
        if (strain > worst) worst = strain;
      }
    }
    return Math.sqrt(worst);
  }

  private limitStrain(): void {
    const worst = this.worstStrain();
    if (worst <= MAX_STRAIN) return;
    const keep = MAX_STRAIN / worst;
    const count = this.nodes.length;
    const mean = { x: 0, y: 0, vx: 0, vy: 0 };
    for (const node of this.nodes) {
      mean.x += (node.x - node.targetX) / count;
      mean.y += (node.y - node.targetY) / count;
      mean.vx += node.vx / count;
      mean.vy += node.vy / count;
    }
    for (const node of this.nodes) {
      node.x = node.targetX + lerp(mean.x, node.x - node.targetX, keep);
      node.y = node.targetY + lerp(mean.y, node.y - node.targetY, keep);
      node.vx = lerp(mean.vx, node.vx, keep);
      node.vy = lerp(mean.vy, node.vy, keep);
    }
  }
}
