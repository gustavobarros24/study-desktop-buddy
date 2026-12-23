import { EXPRESSIONS, MOOD_KICKS, POSE_KEYS, type Pose, type SlimeMood } from './expressions';
import { approach, TAU, type Point } from './math';
import { prefersReducedMotion } from './motionPreference';
import { SoftBody, type Drive } from './softBody';

const REDUCED_LIVELINESS = 0.12;
const BLINK_CLOSE = 0.11;
const BLINK_OPEN = 0.2;
const AWAKE_SECONDS = 10;
const SETTLED_ENERGY = 0.4;
const SETTLED_GAZE = 0.01;
const SPELL_EVERY = 16;
const SPELL_SECONDS = 4;

export const STILL: Drive = {
  ax: 0,
  ay: 0,
  vx: 0,
  vy: 0,
  grip: 0,
  lift: 0,
  airborne: 0,
  liveliness: 1,
};

export const livelinessNow = (): number => (prefersReducedMotion() ? REDUCED_LIVELINESS : 1);

export class SlimeCharacter {
  readonly body = new SoftBody();
  readonly pose: Pose = { ...EXPRESSIONS.idle };
  readonly gaze = { x: 0, y: 0 };
  time = 0;
  breathPhase = 0;
  blink = 0;
  emblemAmount: number;
  crouch = 0;
  lean = 0;
  lookAt: Point | null = null;
  curiosity: Point | null = null;
  talking = false;
  hasEmblem: boolean;

  private mood: SlimeMood;
  private vigour = 1;
  private awakeUntil = AWAKE_SECONDS;
  private blinkStartsAt = 2;
  private glance = { x: 0, y: 0, until: 0 };
  private stirs = 0;
  private readonly gazeTarget = { x: 0, y: 0 };

  constructor(mood: SlimeMood, hasEmblem: boolean) {
    this.mood = mood;
    this.hasEmblem = hasEmblem;
    this.emblemAmount = hasEmblem ? 1 : 0;
    Object.assign(this.pose, EXPRESSIONS[mood]);
  }

  get isStill(): boolean {
    return (
      !this.isAwake &&
      this.vigour < 0.01 &&
      this.time < this.blinkStartsAt &&
      !this.talking &&
      this.body.energy < SETTLED_ENERGY &&
      Math.hypot(this.gazeTarget.x - this.gaze.x, this.gazeTarget.y - this.gaze.y) < SETTLED_GAZE
    );
  }

  wake(seconds = AWAKE_SECONDS): void {
    this.awakeUntil = Math.max(this.awakeUntil, this.time + seconds);
  }

  stir(): void {
    this.stirs += 1;
    this.blinkStartsAt = this.time;
    this.glance.until = this.time;
    if (this.stirs % SPELL_EVERY === 0) this.wake(SPELL_SECONDS);
  }

  setMood(mood: SlimeMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.wake();
    const kick = MOOD_KICKS[mood];
    if (kick && !prefersReducedMotion()) this.body.kick(kick);
  }

  glanceAt(point: Point, seconds: number): void {
    this.glance = { ...point, until: this.time + seconds };
  }

  step(dt: number, drive: Drive): void {
    this.time += dt;
    const target = EXPRESSIONS[this.mood];
    for (const key of POSE_KEYS) this.pose[key] = approach(this.pose[key], target[key], 11, dt);
    const lively = this.isAwake;
    this.vigour = approach(this.vigour, lively ? 1 : 0, lively ? 2 : 1.4, dt);
    this.breathPhase = (this.breathPhase + dt * TAU * this.pose.breathRate) % TAU;
    this.stepBody(dt, drive);
    this.stepGaze(dt);
    this.stepBlink();
    this.emblemAmount = approach(this.emblemAmount, this.hasEmblem ? 1 : 0, 9, dt);
  }

  private get isAwake(): boolean {
    return this.time < this.awakeUntil && !prefersReducedMotion();
  }

  get breath(): number {
    return Math.sin(this.breathPhase) * this.vigour;
  }

  private stepBody(dt: number, drive: Drive): void {
    const { pose, crouch } = this;
    const breath = this.breath * pose.breathDepth;
    this.body.step(
      dt,
      {
        scaleX: pose.scaleX * (1 - breath * 0.6) * (1 + 0.13 * crouch),
        scaleY: pose.scaleY * (1 + breath) * (1 - 0.2 * crouch),
        lean: this.lean,
        featureX: pose.featureX,
        featureY: pose.featureY,
      },
      drive,
    );
  }

  private stepGaze(dt: number): void {
    let { x, y } = this.wander();
    const focus = this.lookAt ?? this.curiosity;
    if (focus) {
      const dy = focus.y + this.body.height * 0.5;
      const distance = Math.hypot(focus.x, dy) || 1;
      const strength = Math.tanh(distance / 170);
      x = (focus.x / distance) * strength;
      y = (dy / distance) * strength;
    }
    if (!this.lookAt && this.mood === 'focused') {
      const line = this.time % 2.6;
      const reading = (Math.floor(Math.min(line, 2.2) / 0.44) / 5 - 0.5) * 0.7;
      x = x * 0.3 + reading * this.vigour;
      y = y * 0.3 + 0.55;
    }
    this.gazeTarget.x = x * this.pose.gazeReach;
    this.gazeTarget.y = y * this.pose.gazeReach;
    this.gaze.x = approach(this.gaze.x, this.gazeTarget.x, 16, dt);
    this.gaze.y = approach(this.gaze.y, this.gazeTarget.y, 16, dt);
  }

  private wander(): Point {
    if (this.time > this.glance.until) {
      const rests = Math.random() < 0.55;
      this.glance = {
        x: rests ? 0 : Math.random() * 1.4 - 0.7,
        y: rests ? 0 : Math.random() * 0.8 - 0.4,
        until: this.time + 1 + Math.random() * 2.4,
      };
    }
    return this.glance;
  }

  private stepBlink(): void {
    const elapsed = this.time - this.blinkStartsAt;
    if (elapsed < 0) this.blink = 0;
    else if (elapsed < BLINK_CLOSE) this.blink = elapsed / BLINK_CLOSE;
    else if (elapsed < BLINK_CLOSE + BLINK_OPEN) {
      this.blink = 1 - (elapsed - BLINK_CLOSE) / BLINK_OPEN;
    } else {
      this.blink = 0;
      this.blinkStartsAt = this.time + (Math.random() < 0.16 ? 0.12 : 2.2 + Math.random() * 3.4);
    }
  }
}
