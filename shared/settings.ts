export type Language = 'pt-PT' | 'en-US';
export type Theme = 'light' | 'dark';

export interface StudyPlan {
  readonly studyMinutes: number;
  readonly breakMinutes: number;
  readonly rounds: number;
}

export interface EmblemPlacement {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly rotation: number;
  readonly opacity: number;
}

export interface Emblem {
  readonly url: string;
  readonly name: string;
  readonly ratio: number;
  readonly placement: EmblemPlacement;
}

export interface Settings {
  readonly language: Language;
  readonly theme: Theme;
  readonly slimeColor: string;
  readonly plan: StudyPlan;
  readonly emblem: Emblem | null;
}

export type Preferences = Pick<Settings, 'language' | 'theme' | 'slimeColor' | 'plan'>;

export interface EmblemUpload {
  readonly name: string;
  readonly ratio: number;
  readonly png: Uint8Array;
}

export const PLAN_LIMITS = {
  studyMinutes: { min: 1, max: 120 },
  breakMinutes: { min: 1, max: 30 },
  rounds: { min: 1, max: 8 },
} as const;

export const EMBLEM_LIMITS = {
  x: { min: -90, max: 90 },
  y: { min: -140, max: -8 },
  size: { min: 10, max: 150 },
  rotation: { min: -180, max: 180 },
  opacity: { min: 10, max: 100 },
} as const;

export const EMBLEM_MAX_BYTES = 4 * 1024 * 1024;

export const DEFAULT_PLACEMENT: EmblemPlacement = {
  x: 0,
  y: -34,
  size: 26,
  rotation: 0,
  opacity: 90,
};

export const DEFAULT_PREFERENCES: Preferences = {
  language: 'pt-PT',
  theme: 'dark',
  slimeColor: '#8f78ff',
  plan: { studyMinutes: 25, breakMinutes: 5, rounds: 4 },
};
