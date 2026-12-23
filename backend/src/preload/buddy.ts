import { contextBridge, ipcRenderer } from 'electron';
import {
  GUARD_CHANNELS,
  STAGE_CHANNELS,
  type BuddyApi,
  type GuardState,
  type Stage,
} from '@shared/buddy';
import { MENU_CHANNELS } from '@shared/channels';
import { sessionReader, settingsReader, subscribe } from './readers';

const api: BuddyApi = {
  settings: settingsReader,
  session: sessionReader,
  stage: {
    get: () => ipcRenderer.invoke(STAGE_CHANNELS.get) as Promise<Stage>,
    onChange: (listener) => subscribe(STAGE_CHANNELS.changed, listener),
    moveTo: (displayId) => ipcRenderer.invoke(STAGE_CHANNELS.moveTo, displayId) as Promise<Stage>,
    setInteractive: (interactive) => ipcRenderer.send(STAGE_CHANNELS.setInteractive, interactive),
  },
  guard: {
    get: () => ipcRenderer.invoke(GUARD_CHANNELS.get) as Promise<GuardState>,
    onChange: (listener) => subscribe(GUARD_CHANNELS.changed, listener),
    confirmWarning: (id) => ipcRenderer.send(GUARD_CHANNELS.confirmWarning, id),
  },
  openMenu: () => ipcRenderer.send(MENU_CHANNELS.open),
};

contextBridge.exposeInMainWorld('buddyApi', api);
