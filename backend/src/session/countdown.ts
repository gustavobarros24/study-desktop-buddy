const CHECK_INTERVAL_MS = 15_000;
const INTERRUPTION_MS = 20_000;
const CLOCK_TOLERANCE_MS = 500;

export interface CountdownEvents {
  readonly onExpire: (deadline: number) => void;
  readonly onClockShift: () => void;
  readonly onInterrupted: (remainingMs: number) => void;
}

export interface Countdown {
  remainingMs(): number;
  endsAt(): number;
  cancel(): void;
}

export const now = (): number => performance.now();

export function startCountdown(deadline: number, events: CountdownEvents): Countdown {
  const project = (): number => Math.round(Date.now() + deadline - now());
  let endsAt = project();
  let timer: NodeJS.Timeout | undefined;

  const schedule = (): void => {
    const scheduledAt = now();
    const delay = Math.min(Math.max(deadline - scheduledAt, 0), CHECK_INTERVAL_MS);
    timer = setTimeout(() => check(scheduledAt, scheduledAt + delay), Math.ceil(delay));
  };

  const check = (scheduledAt: number, expectedAt: number): void => {
    if (now() - expectedAt > INTERRUPTION_MS) {
      events.onInterrupted(deadline - scheduledAt);
      return;
    }
    if (now() >= deadline) {
      events.onExpire(deadline);
      return;
    }
    schedule();
    const projected = project();
    if (Math.abs(projected - endsAt) <= CLOCK_TOLERANCE_MS) return;
    endsAt = projected;
    events.onClockShift();
  };

  schedule();
  return {
    remainingMs: () => Math.max(0, deadline - now()),
    endsAt: () => endsAt,
    cancel: () => clearTimeout(timer),
  };
}
