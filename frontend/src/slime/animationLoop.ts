import { clamp } from './math';
import { onMotionPreferenceChange, prefersReducedMotion } from './motionPreference';

const STEP_SECONDS = 1 / 240;
const MAX_CATCH_UP_SECONDS = 0.1;
const CALM_FRAME_MS = 30;
const STIR_MIN_MS = 4000;
const STIR_SPREAD_MS = 5000;

export type Pace = 'active' | 'calm' | 'still';

export interface AnimationSubject {
  readonly pace: Pace;
  step(dt: number): void;
  render(alpha: number): void;
  stir(): void;
}

export interface AnimationLoop {
  wake(): void;
  stop(): void;
}

export function startAnimationLoop(subject: AnimationSubject): AnimationLoop {
  let frame = 0;
  let timer = 0;
  let last = 0;
  let pending = 0;
  let resting = true;

  const cancel = (): void => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = 0;
    timer = 0;
    resting = true;
  };

  const requestFrame = (): void => {
    frame = requestAnimationFrame(advance);
  };

  const advance = (time: number): void => {
    pending += clamp((time - last) / 1000, 0, MAX_CATCH_UP_SECONDS);
    last = time;
    while (pending >= STEP_SECONDS) {
      subject.step(STEP_SECONDS);
      pending -= STEP_SECONDS;
    }
    subject.render(pending / STEP_SECONDS);
    if (subject.pace === 'active') requestFrame();
    else if (subject.pace === 'calm') timer = window.setTimeout(requestFrame, CALM_FRAME_MS);
    else rest();
  };

  const rest = (): void => {
    resting = true;
    if (prefersReducedMotion()) return;
    timer = window.setTimeout(
      () => {
        subject.stir();
        wake();
      },
      STIR_MIN_MS + Math.random() * STIR_SPREAD_MS,
    );
  };

  const wake = (): void => {
    if (!resting || document.hidden) return;
    clearTimeout(timer);
    resting = false;
    last = performance.now();
    requestFrame();
  };

  const restart = (): void => {
    cancel();
    wake();
  };

  document.addEventListener('visibilitychange', restart);
  const stopWatchingMotion = onMotionPreferenceChange(restart);
  wake();
  return {
    wake,
    stop: () => {
      cancel();
      document.removeEventListener('visibilitychange', restart);
      stopWatchingMotion();
    },
  };
}
