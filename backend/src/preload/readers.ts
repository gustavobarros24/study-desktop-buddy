import { ipcRenderer } from 'electron';
import type { SessionReader, SettingsReader, Unsubscribe } from '@shared/api';
import { SESSION_CHANNELS, SETTINGS_CHANNELS } from '@shared/channels';
import type { SessionState } from '@shared/session';
import type { Settings } from '@shared/settings';

export function subscribe<T>(channel: string, listener: (value: T) => void): Unsubscribe {
  const forward = (_event: unknown, value: T): void => listener(value);
  ipcRenderer.on(channel, forward);
  return () => {
    ipcRenderer.removeListener(channel, forward);
  };
}

export const settingsReader: SettingsReader = {
  get: () => ipcRenderer.invoke(SETTINGS_CHANNELS.get) as Promise<Settings>,
  onChange: (listener) => subscribe(SETTINGS_CHANNELS.changed, listener),
};

export const sessionReader: SessionReader = {
  get: () => ipcRenderer.invoke(SESSION_CHANNELS.get) as Promise<SessionState>,
  onChange: (listener) => subscribe(SESSION_CHANNELS.changed, listener),
};
