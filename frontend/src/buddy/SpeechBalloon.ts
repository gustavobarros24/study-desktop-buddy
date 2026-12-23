import { fixed } from '@/slime/contours';
import { approach, clamp, type Point } from '@/slime/math';
import { prefersReducedMotion } from '@/slime/motionPreference';
import { burstBalloon, roundBalloon } from './balloonShape';
import type { Message } from './lines';

const POP_STIFFNESS = 260;
const POP_DAMPING = 20;
const MARGIN = 20;
const BASE_SECONDS = 1.9;
const SECONDS_PER_LETTER = 0.052;
const SIDE_LOYALTY = 45;

export interface BalloonElements {
  readonly root: HTMLElement;
  readonly shout: HTMLElement;
  readonly text: HTMLElement;
  readonly outlines: readonly SVGPathElement[];
}

export interface BalloonSubject extends Point {
  readonly halfWidth: number;
  readonly height: number;
}

export interface Bounds {
  readonly width: number;
  readonly height: number;
}

interface Spot extends Point {
  readonly side: string;
}

export class SpeechBalloon {
  private isOpen = false;
  private isStern = false;
  private scale = 0;
  private scaleVelocity = 0;
  private remaining = 0;
  private talkTime = 0;
  private side: string | null = null;
  private x = 0;
  private y = 0;
  private width = 0;
  private height = 0;
  private tail: Point = { x: 0, y: 0 };

  constructor(private readonly elements: BalloonElements) {}

  get isVisible(): boolean {
    return this.isOpen;
  }

  get isActive(): boolean {
    return this.isOpen || this.scale > 0;
  }

  get isTalking(): boolean {
    return this.isOpen && this.talkTime > 0;
  }

  say({ tone, shout = '', text }: Message): void {
    const { root } = this.elements;
    this.isStern = tone === 'stern';
    this.elements.shout.textContent = shout;
    this.elements.text.textContent = text;
    root.dataset['tone'] = tone;
    this.width = root.offsetWidth;
    this.height = root.offsetHeight;
    this.remaining = BASE_SECONDS + (text.length + shout.length) * SECONDS_PER_LETTER;
    this.talkTime = 0.5 + text.length * 0.022;
    this.isOpen = true;
    this.side = null;
    this.scale = prefersReducedMotion() ? 1 : 0.2;
    this.scaleVelocity = 0;
  }

  dismiss(): void {
    this.isOpen = false;
  }

  step(dt: number, subject: BalloonSubject, bounds: Bounds): void {
    if (!this.isActive) return;
    if (this.isOpen) {
      this.remaining -= dt;
      this.talkTime -= dt;
      if (this.remaining <= 0) this.dismiss();
    }
    this.stepScale(dt);
    if (this.scale === 0) this.clear();
    else this.place(dt, subject, bounds);
  }

  render(): void {
    const { root, outlines } = this.elements;
    root.style.opacity = this.scale > 0 ? '1' : '0';
    if (this.scale <= 0) return;
    const shape = this.isStern ? burstBalloon : roundBalloon;
    const outline = shape(this.width / 2, this.height / 2, this.tail);
    for (const path of outlines) path.setAttribute('d', outline);
    root.style.transformOrigin = `${fixed(this.width / 2 + this.tail.x)}px ${fixed(this.height / 2 + this.tail.y)}px`;
    root.style.transform = `translate3d(${fixed(this.x - this.width / 2)}px, ${fixed(this.y - this.height / 2)}px, 0) scale(${this.scale.toFixed(3)})`;
  }

  private stepScale(dt: number): void {
    const target = this.isOpen ? 1 : 0;
    if (prefersReducedMotion()) {
      this.scale = target;
      return;
    }
    this.scaleVelocity +=
      ((target - this.scale) * POP_STIFFNESS - this.scaleVelocity * POP_DAMPING) * dt;
    this.scale = Math.max(0, this.scale + this.scaleVelocity * dt);
    if (!this.isOpen && this.scale < 0.05) this.scale = 0;
  }

  private clear(): void {
    this.elements.shout.textContent = '';
    this.elements.text.textContent = '';
    this.scaleVelocity = 0;
  }

  private candidates(subject: BalloonSubject): readonly Spot[] {
    const beside = subject.halfWidth + 46 + this.width / 2;
    const diagonal = subject.halfWidth * 0.3 + this.width / 2;
    const raised = subject.y - subject.height - this.height / 2 - 20;
    const level = subject.y - subject.height * 0.62;
    return [
      { side: 'right', x: subject.x + diagonal, y: raised },
      { side: 'left', x: subject.x - diagonal, y: raised },
      { side: 'besideRight', x: subject.x + beside, y: level },
      { side: 'besideLeft', x: subject.x - beside, y: level },
      { side: 'above', x: subject.x, y: raised - 22 },
      { side: 'below', x: subject.x, y: subject.y + 44 + this.height / 2 },
    ];
  }

  private chooseSpot(subject: BalloonSubject, bounds: Bounds): Spot | null {
    const halfWidth = this.width / 2 + MARGIN;
    const halfHeight = this.height / 2 + MARGIN;
    let best: Spot | null = null;
    let lowest = Infinity;
    for (const [preference, ideal] of this.candidates(subject).entries()) {
      const x = clamp(ideal.x, halfWidth, Math.max(halfWidth, bounds.width - halfWidth));
      const y = clamp(ideal.y, halfHeight, Math.max(halfHeight, bounds.height - halfHeight));
      const overlapX = halfWidth + subject.halfWidth * 0.82 - Math.abs(x - subject.x);
      const middle = subject.y - subject.height * 0.45;
      const overlapY = halfHeight + subject.height * 0.45 - Math.abs(y - middle);
      const cost =
        Math.hypot(x - ideal.x, y - ideal.y) +
        Math.max(0, overlapX) * Math.max(0, overlapY) * 0.05 +
        preference * 14 -
        (ideal.side === this.side ? SIDE_LOYALTY : 0);
      if (cost >= lowest) continue;
      lowest = cost;
      best = { side: ideal.side, x, y };
    }
    return best;
  }

  private place(dt: number, subject: BalloonSubject, bounds: Bounds): void {
    const spot = this.chooseSpot(subject, bounds);
    if (!spot) return;
    if (spot.side !== this.side) {
      if (this.side && !prefersReducedMotion()) this.scale = Math.min(this.scale, 0.62);
      this.side = spot.side;
      this.x = spot.x;
      this.y = spot.y;
    }
    this.x = approach(this.x, spot.x, 26, dt);
    this.y = approach(this.y, spot.y, 26, dt);
    this.tail = this.aimTail(subject);
  }

  private aimTail(subject: BalloonSubject): Point {
    const faceY = subject.y - subject.height * 0.5;
    const dx = this.x - subject.x;
    const dy = this.y - faceY;
    const distance = Math.hypot(dx / (subject.halfWidth * 0.94), dy / (subject.height * 0.55));
    const edge = distance > 1 ? 1 / distance : 1;
    return { x: subject.x + dx * edge - this.x, y: faceY + dy * edge - this.y };
  }
}
