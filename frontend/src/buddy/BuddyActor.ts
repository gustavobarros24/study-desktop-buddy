import type { Stage } from '@shared/buddy';
import type { Pace } from '@/slime/animationLoop';
import { livelinessNow, type SlimeCharacter } from '@/slime/character';
import { approach, clamp, type Point } from '@/slime/math';
import type { Drive } from '@/slime/softBody';
import type { BalloonSubject } from './SpeechBalloon';

const FOLLOW_RATE = 27;
const DRAG_LIFT = 20;
const GRAVITY = 1700;
const INERTIA = 0.62;
const INERTIA_SECONDS = 0.045;
const MAX_DRIVE_SPEED = 1100;
const LIVELY_ENERGY = 30;
const SIDE_MARGIN = 6;
const TOP_MARGIN = 6;
const FLOOR_MARGIN = 14;
const HOME_INSET = 60;

interface Drag extends Point {
  readonly offsetX: number;
  readonly offsetY: number;
}

export class BuddyActor {
  opacity = 1;
  lift = 0;
  liftIsScripted = false;
  position: Point;

  private readonly velocity = { x: 0, y: 0 };
  private readonly driver = { x: 0, y: 0, vx: 0, vy: 0 };
  private liftVelocity = 0;
  private grip = 0;
  private drag: Drag | null = null;
  private restingTarget: Point | null = null;
  private grabbed = false;
  private stage: Stage;

  constructor(
    readonly character: SlimeCharacter,
    stage: Stage,
  ) {
    this.stage = stage;
    this.position = this.clampToStage({ x: stage.width - HOME_INSET - 101, y: stage.height });
    this.teleport(this.position);
  }

  get isHeld(): boolean {
    return this.drag !== null;
  }

  get wasGrabbed(): boolean {
    return this.grabbed;
  }

  get isRecovering(): boolean {
    return this.isHeld || (this.grabbed && !this.isSettled);
  }

  get isSettled(): boolean {
    return !this.drag && this.lift === 0 && !this.restingTarget;
  }

  get pace(): Pace {
    if (!this.isSettled || this.character.body.energy > LIVELY_ENERGY) return 'active';
    return this.character.isStill ? 'still' : 'calm';
  }

  get subject(): BalloonSubject {
    const { halfWidth, height } = this.character.body;
    return { x: this.position.x, y: this.position.y - this.lift, halfWidth, height };
  }

  setStage(stage: Stage): void {
    this.stage = stage;
    this.restingTarget = null;
    this.teleport(this.clampToStage(this.position));
  }

  clampToStage({ x, y }: Point): Point {
    const { halfWidth, height } = this.character.body;
    const side = halfWidth + SIDE_MARGIN;
    const top = height + TOP_MARGIN;
    return {
      x: clamp(x, side, Math.max(side, this.stage.width - side)),
      y: clamp(y, top, Math.max(top, this.stage.height - FLOOR_MARGIN)),
    };
  }

  toLocal({ x, y }: Point): Point {
    return { x: x - this.position.x, y: y - this.position.y + this.lift };
  }

  contains(point: Point): boolean {
    if (this.opacity < 0.5) return false;
    const { x, y } = this.toLocal(point);
    let isInside = false;
    for (const { contour, after } of this.character.body.nodes) {
      const next = after.contour;
      if (contour.y > y === next.y > y) continue;
      const crossing = contour.x + ((y - contour.y) / (next.y - contour.y)) * (next.x - contour.x);
      if (x < crossing) isInside = !isInside;
    }
    return isInside;
  }

  grab(point: Point): void {
    const local = this.toLocal(point);
    this.character.body.grabAt(local.x, local.y);
    this.drag = { ...point, offsetX: local.x, offsetY: local.y };
    this.grabbed = true;
    this.opacity = 1;
    this.endStunt();
  }

  dragTo(point: Point): void {
    if (this.drag) this.drag = { ...this.drag, ...point };
  }

  release(): void {
    if (!this.drag) return;
    this.restingTarget = this.dragTarget(this.drag);
    this.drag = null;
  }

  forgetGrab(): void {
    this.grabbed = false;
  }

  endStunt(): void {
    this.liftIsScripted = false;
    this.character.crouch = 0;
    this.character.lean = 0;
  }

  teleport(point: Point): void {
    this.position = { ...point };
    Object.assign(this.velocity, { x: 0, y: 0 });
    Object.assign(this.driver, { x: point.x, y: point.y - this.lift, vx: 0, vy: 0 });
  }

  step(dt: number): void {
    this.stepPosition(dt);
    this.stepLift(dt);
    this.character.step(dt, this.measureDrive(dt));
  }

  private dragTarget({ x, y, offsetX, offsetY }: Drag): Point {
    return this.clampToStage({ x: x - offsetX, y: y - offsetY + this.lift });
  }

  private stepPosition(dt: number): void {
    const { velocity } = this;
    const target = this.drag ? this.dragTarget(this.drag) : this.restingTarget;
    if (!target) {
      velocity.x = 0;
      velocity.y = 0;
      return;
    }
    const gapX = target.x - this.position.x;
    const gapY = target.y - this.position.y;
    velocity.x += FOLLOW_RATE * (FOLLOW_RATE * gapX - 2 * velocity.x) * dt;
    velocity.y += FOLLOW_RATE * (FOLLOW_RATE * gapY - 2 * velocity.y) * dt;
    this.position = {
      x: this.position.x + velocity.x * dt,
      y: this.position.y + velocity.y * dt,
    };
    if (!this.drag && Math.hypot(gapX, gapY) < 0.05) this.restingTarget = null;
  }

  private stepLift(dt: number): void {
    this.grip = approach(this.grip, this.drag ? 1 : 0, this.drag ? 30 : 22, dt);
    if (this.drag) {
      this.lift = approach(this.lift, DRAG_LIFT, 14, dt);
      this.liftVelocity = 0;
      return;
    }
    if (this.liftIsScripted || this.lift <= 0) return;
    this.liftVelocity -= GRAVITY * dt;
    this.lift += this.liftVelocity * dt;
    if (this.lift > 0) return;
    this.character.body.land(-this.liftVelocity * livelinessNow());
    this.lift = 0;
    this.liftVelocity = 0;
  }

  private measureDrive(dt: number): Drive {
    const { driver } = this;
    const worldY = this.position.y - this.lift;
    let vx = (this.position.x - driver.x) / dt;
    let vy = (worldY - driver.y) / dt;
    driver.x = this.position.x;
    driver.y = worldY;
    const speed = Math.hypot(vx, vy);
    if (speed > 0) {
      const limited = (MAX_DRIVE_SPEED * Math.tanh(speed / MAX_DRIVE_SPEED)) / speed;
      vx *= limited;
      vy *= limited;
    }
    const gapX = vx - driver.vx;
    const gapY = vy - driver.vy;
    const blend = 1 - Math.exp(-dt / INERTIA_SECONDS);
    driver.vx += gapX * blend;
    driver.vy += gapY * blend;
    const liveliness = livelinessNow();
    const gain = (INERTIA * liveliness * blend) / dt;
    return {
      ax: gapX * gain,
      ay: gapY * gain,
      vx: driver.vx,
      vy: driver.vy,
      grip: this.grip,
      lift: this.lift,
      airborne: Math.max(this.grip, clamp(this.lift / 20, 0, 1)),
      liveliness,
    };
  }
}
