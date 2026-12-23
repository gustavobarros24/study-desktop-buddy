import type { StudyPlan } from './settings';

export type SessionPhase = 'study' | 'break';

interface ActiveSession {
  readonly plan: StudyPlan;
  readonly phase: SessionPhase;
  readonly round: number;
}

export type SessionState =
  | { readonly status: 'idle' }
  | (ActiveSession & { readonly status: 'running'; readonly phaseEndsAt: number })
  | (ActiveSession & { readonly status: 'paused'; readonly remainingMs: number })
  | { readonly status: 'finished'; readonly plan: StudyPlan };
