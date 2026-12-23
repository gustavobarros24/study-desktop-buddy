import { join } from 'node:path';
import { app, type BrowserWindow, type WebPreferences } from 'electron';
import type { WindowRole } from './registry';

export function rendererPreferences(role: WindowRole): WebPreferences {
  return {
    preload: join(import.meta.dirname, `../preload/${role}.cjs`),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
  };
}

export async function loadRenderer(window: BrowserWindow, role: WindowRole): Promise<void> {
  const devServer = app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL'];
  if (devServer) await window.loadURL(`${devServer}/${role}.html`);
  else await window.loadFile(join(import.meta.dirname, `../renderer/${role}.html`));
}
