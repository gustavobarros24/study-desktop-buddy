import type { SessionPhase, SessionState } from '@shared/session';
import type { StudyPlan } from '@shared/settings';

export interface Segment {
  readonly phase: SessionPhase;
  readonly round: number;
  readonly minutes: number;
}

export type ActiveSession = Extract<SessionState, { status: 'running' | 'paused' }>;

export interface Progress {
  readonly index: number;
  readonly fraction: number;
  readonly phaseLeftMs: number;
  readonly sessionLeftMs: number;
}

const MINUTE_MS = 60_000;

export function buildSegments({ studyMinutes, breakMinutes, rounds }: StudyPlan): Segment[] {
  return Array.from({ length: rounds }, (_, index): Segment[] => {
    const round = index + 1;
    const study: Segment = { phase: 'study', round, minutes: studyMinutes };
    return round < rounds ? [study, { phase: 'break', round, minutes: breakMinutes }] : [study];
  }).flat();
}

export const totalMinutes = (segments: readonly Segment[], phase?: SessionPhase): number =>
  segments
    .filter((segment) => !phase || segment.phase === phase)
    .reduce((total, { minutes }) => total + minutes, 0);

export const isActive = (session: SessionState): session is ActiveSession =>
  session.status === 'running' || session.status === 'paused';

export function measureProgress(
  session: ActiveSession,
  segments: readonly Segment[],
  now: number,
): Progress {
  const index = segments.findIndex(
    ({ phase, round }) => phase === session.phase && round === session.round,
  );
  const phaseMs = (segments[index]?.minutes ?? 0) * MINUTE_MS;
  const remaining = session.status === 'running' ? session.phaseEndsAt - now : session.remainingMs;
  const phaseLeftMs = Math.min(phaseMs, Math.max(0, remaining));
  return {
    index,
    fraction: phaseMs ? 1 - phaseLeftMs / phaseMs : 0,
    phaseLeftMs,
    sessionLeftMs: phaseLeftMs + totalMinutes(segments.slice(index + 1)) * MINUTE_MS,
  };
}
