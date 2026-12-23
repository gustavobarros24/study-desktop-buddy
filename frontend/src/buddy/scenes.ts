import { smoothstep, TAU, type Point } from '@/slime/math';
import { prefersReducedMotion } from '@/slime/motionPreference';
import type { BuddyActor } from './BuddyActor';

export type Scene = Generator<undefined, void, number>;

const FADE_SECONDS = 0.18;
const ARRIVAL_DISTANCE = 8;
const MAX_ATTEMPTS = 6;

export function* wait(seconds: number): Scene {
  let elapsed = 0;
  while (elapsed < seconds) elapsed += yield;
}

export function* waitWhile(condition: () => boolean): Scene {
  while (condition()) yield;
}

export function* runWhile(condition: () => boolean, scene: Scene): Scene {
  let step = scene.next(0);
  while (!step.done && condition()) step = scene.next(yield);
}

export function* fadeOut(actor: BuddyActor): Scene {
  for (let elapsed = 0; elapsed < FADE_SECONDS; elapsed += yield) {
    actor.opacity = 1 - elapsed / FADE_SECONDS;
  }
  actor.opacity = 0;
}

export function* fadeIn(actor: BuddyActor): Scene {
  for (let elapsed = 0; elapsed < FADE_SECONDS; elapsed += yield) {
    actor.opacity = elapsed / FADE_SECONDS;
  }
  actor.opacity = 1;
}

function* blinkTo(actor: BuddyActor, target: Point): Scene {
  yield* fadeOut(actor);
  if (actor.wasGrabbed) {
    actor.opacity = 1;
    return;
  }
  actor.teleport(target);
  yield* fadeIn(actor);
}

function* glideTo(actor: BuddyActor, target: Point): Scene {
  const { character } = actor;
  const from = actor.position;
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;
  const heading = Math.sign(dx);
  for (let elapsed = 0; elapsed < 0.38; elapsed += yield) {
    if (actor.wasGrabbed) return;
    character.crouch = 0.8 * smoothstep(elapsed / 0.3);
    character.lean = -heading * 14 * character.crouch;
  }
  character.crouch = 0;
  actor.liftIsScripted = true;
  const duration = 0.85 + distance / 620;
  const sway = Math.min(38, distance * 0.09);
  for (let elapsed = 0; elapsed < duration; elapsed += yield) {
    if (actor.wasGrabbed) return;
    const progress = elapsed / duration;
    const eased = progress ** 3 * (progress * (progress * 6 - 15) + 10);
    const arc = Math.sin(Math.PI * progress);
    const wave = Math.sin(eased * TAU) * sway * arc;
    actor.position = {
      x: from.x + dx * eased - (dy / distance) * wave,
      y: from.y + dy * eased + (dx / distance) * wave,
    };
    actor.lift = 42 * smoothstep(progress / 0.3) * smoothstep((1 - progress) / 0.22);
    character.lean = heading * -22 * arc;
  }
  actor.position = { ...target };
  actor.lift = 0;
  actor.endStunt();
  yield* wait(0.25);
}

export const travelTo = (actor: BuddyActor, target: Point): Scene =>
  prefersReducedMotion() ? blinkTo(actor, target) : glideTo(actor, target);

export function* reach(actor: BuddyActor, getTarget: () => Point): Scene {
  const isAway = (): boolean => {
    const target = getTarget();
    const gap = Math.hypot(actor.position.x - target.x, actor.position.y - target.y);
    return gap >= ARRIVAL_DISTANCE;
  };
  for (let attempt = 0; attempt < MAX_ATTEMPTS && isAway(); attempt += 1) {
    actor.forgetGrab();
    yield* travelTo(actor, getTarget());
    actor.endStunt();
    yield* waitWhile(() => !actor.isSettled);
  }
}

export function* leanIntoButton(actor: BuddyActor, direction: number): Scene {
  if (prefersReducedMotion()) return;
  const { character } = actor;
  for (let elapsed = 0; elapsed < 0.4 && !actor.wasGrabbed; elapsed += yield) {
    character.crouch = 0.7 * smoothstep(elapsed / 0.3);
    character.lean = -20 * direction * smoothstep(elapsed / 0.3);
  }
  character.crouch = 0;
  character.lean = 58 * direction;
  yield* wait(0.14);
}
