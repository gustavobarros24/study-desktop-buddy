import type { SessionState } from './session';
import type { EmblemPlacement, EmblemUpload, Preferences, Settings, StudyPlan } from './settings';

export type Unsubscribe = () => void;

export interface SettingsReader {
  get(): Promise<Settings>;
  onChange(listener: (settings: Settings) => void): Unsubscribe;
}

export interface SessionReader {
  get(): Promise<SessionState>;
  onChange(listener: (state: SessionState) => void): Unsubscribe;
}

export interface SettingsEditor extends SettingsReader {
  update(patch: Partial<Preferences>): Promise<void>;
  importEmblem(upload: EmblemUpload): Promise<void>;
  placeEmblem(placement: EmblemPlacement): Promise<void>;
  removeEmblem(): Promise<void>;
}

export interface SessionControls extends SessionReader {
  start(plan: StudyPlan): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
}

export interface MenuApi {
  readonly settings: SettingsEditor;
  readonly session: SessionControls;
  readonly ready: () => void;
  readonly close: () => void;
}
