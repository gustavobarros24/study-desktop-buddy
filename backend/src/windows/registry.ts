import type { BrowserWindow, WebContents } from 'electron';

export type WindowRole = 'buddy' | 'menu';

export interface WindowRegistry {
  register(role: WindowRole, window: BrowserWindow): void;
  get(role: WindowRole): BrowserWindow | undefined;
  roleOf(contents: WebContents): WindowRole | undefined;
  broadcast(channel: string, payload: unknown): void;
}

export function createWindowRegistry(): WindowRegistry {
  const windows = new Map<WindowRole, BrowserWindow>();
  return {
    register: (role, window) => {
      windows.set(role, window);
      window.once('closed', () => {
        if (windows.get(role) === window) windows.delete(role);
      });
    },
    get: (role) => windows.get(role),
    roleOf: (contents) => {
      for (const [role, window] of windows) if (window.webContents === contents) return role;
      return undefined;
    },
    broadcast: (channel, payload) => {
      for (const window of windows.values()) window.webContents.send(channel, payload);
    },
  };
}
