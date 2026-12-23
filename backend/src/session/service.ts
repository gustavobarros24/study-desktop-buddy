import type { SessionReader } from '@shared/api';
import type { SessionPhase, SessionState } from '@shared/session';
import type { StudyPlan } from '@shared/settings';
import { createEmitter } from '../emitter';
import { now, startCountdown, type Countdown } from './countdown';

export interface SessionService {
  get(): SessionState;
  start(plan: StudyPlan): void;
  pause(): void;
  resume(): void;
  stop(): void;
  onChange: SessionReader['onChange'];
}

interface Stage {
  readonly plan: StudyPlan;
  readonly phase: SessionPhase;
  readonly round: number;
}

const MINUTE_MS = 60_000;

const durationOf = ({ plan, phase }: Stage): number =>
  (phase === 'study' ? plan.studyMinutes : plan.breakMinutes) * MINUTE_MS;

function stageAfter({ plan, phase, round }: Stage): Stage | null {
  if (phase === 'break') return { plan, phase: 'study', round: round + 1 };
  return round < plan.rounds ? { plan, phase: 'break', round } : null;
}

export function createSessionService(): SessionService {
  const changes = createEmitter<SessionState>();
  let state: SessionState = { status: 'idle' };
  let countdown: Countdown | undefined;

  const publish = (next: SessionState): void => {
    state = next;
    changes.emit(state);
  };

  const halt = (next: SessionState): void => {
    countdown?.cancel();
    countdown = undefined;
    publish(next);
  };

  const run = (stage: Stage, deadline: number): void => {
    const running = startCountdown(deadline, {
      onExpire: (expiredAt) => {
        const next = stageAfter(stage);
        if (next) run(next, expiredAt + durationOf(next));
        else halt({ status: 'finished', plan: stage.plan });
      },
      onClockShift: () => announce(),
      onInterrupted: (remainingMs) => halt({ ...stage, status: 'paused', remainingMs }),
    });
    const announce = (): void =>
      publish({ ...stage, status: 'running', phaseEndsAt: running.endsAt() });
    countdown = running;
    announce();
  };

  return {
    get: () => state,
    start: (plan) => {
      if (state.status === 'running' || state.status === 'paused') return;
      const stage: Stage = { plan, phase: 'study', round: 1 };
      run(stage, now() + durationOf(stage));
    },
    pause: () => {
      if (state.status !== 'running' || !countdown) return;
      const { plan, phase, round } = state;
      halt({ plan, phase, round, status: 'paused', remainingMs: countdown.remainingMs() });
    },
    resume: () => {
      if (state.status !== 'paused') return;
      const { plan, phase, round, remainingMs } = state;
      run({ plan, phase, round }, now() + remainingMs);
    },
    stop: () => {
      if (state.status !== 'idle') halt({ status: 'idle' });
    },
    onChange: changes.subscribe,
  };
}
