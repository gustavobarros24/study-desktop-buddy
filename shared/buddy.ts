import type { SessionReader, SettingsReader, Unsubscribe } from './api';

export interface Stage {
  readonly displayId: number;
  readonly width: number;
  readonly height: number;
}

export interface StageRect {
  readonly displayId: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type DistractionKind = 'tab' | 'app';

export interface Intervention {
  readonly id: number;
  readonly service: string;
  readonly kind: DistractionKind;
  readonly closable: boolean;
  readonly target: StageRect;
}

export type InterventionOutcome = 'closed' | 'cancelled' | 'kept';

export interface GuardState {
  readonly intervention: Intervention | null;
  readonly outcome: InterventionOutcome | null;
}

export interface StageControls {
  get(): Promise<Stage>;
  onChange(listener: (stage: Stage) => void): Unsubscribe;
  moveTo(displayId: number): Promise<Stage>;
  setInteractive(interactive: boolean): void;
}

export interface GuardReader {
  get(): Promise<GuardState>;
  onChange(listener: (state: GuardState) => void): Unsubscribe;
  confirmWarning(id: number): void;
}

export interface BuddyApi {
  readonly settings: SettingsReader;
  readonly session: SessionReader;
  readonly stage: StageControls;
  readonly guard: GuardReader;
  readonly openMenu: () => void;
}

export const STAGE_CHANNELS = {
  get: 'stage:get',
  changed: 'stage:changed',
  moveTo: 'stage:move-to',
  setInteractive: 'stage:set-interactive',
} as const;

export const GUARD_CHANNELS = {
  get: 'guard:get',
  changed: 'guard:changed',
  confirmWarning: 'guard:confirm-warning',
} as const;
