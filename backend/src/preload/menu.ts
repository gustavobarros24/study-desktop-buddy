import { contextBridge, ipcRenderer } from 'electron';
import type { MenuApi } from '@shared/api';
import { MENU_CHANNELS, SESSION_CHANNELS, SETTINGS_CHANNELS } from '@shared/channels';
import { sessionReader, settingsReader } from './readers';

const invoke = (channel: string, input?: unknown): Promise<void> =>
  ipcRenderer.invoke(channel, input) as Promise<void>;

const api: MenuApi = {
  settings: {
    ...settingsReader,
    update: (patch) => invoke(SETTINGS_CHANNELS.update, patch),
    importEmblem: (upload) => invoke(SETTINGS_CHANNELS.importEmblem, upload),
    placeEmblem: (placement) => invoke(SETTINGS_CHANNELS.placeEmblem, placement),
    removeEmblem: () => invoke(SETTINGS_CHANNELS.removeEmblem),
  },
  session: {
    ...sessionReader,
    start: (plan) => invoke(SESSION_CHANNELS.start, plan),
    pause: () => invoke(SESSION_CHANNELS.pause),
    resume: () => invoke(SESSION_CHANNELS.resume),
    stop: () => invoke(SESSION_CHANNELS.stop),
  },
  ready: () => ipcRenderer.send(MENU_CHANNELS.ready),
  close: () => ipcRenderer.send(MENU_CHANNELS.close),
};

contextBridge.exposeInMainWorld('menuApi', api);
