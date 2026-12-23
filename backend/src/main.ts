import { app, powerMonitor } from 'electron';
import { startBuddy } from './buddy';
import { createIpcRouter } from './ipc/router';
import { createMenu } from './menu';
import { registerSessionIpc } from './session/ipc';
import { createSessionService } from './session/service';
import { serveEmblem } from './settings/emblemProtocol';
import { registerSettingsIpc } from './settings/ipc';
import { createSettingsStore } from './settings/store';
import { createTray } from './tray';
import { createWindowRegistry } from './windows/registry';

async function start(): Promise<void> {
  const registry = createWindowRegistry();
  const router = createIpcRouter(registry);
  const settings = createSettingsStore(app.getPath('userData'));
  const session = createSessionService();
  serveEmblem(settings);
  registerSettingsIpc(router, registry, settings);
  registerSessionIpc(router, registry, session);
  const menu = createMenu({ router, registry, settings });
  createTray({ settings, openMenu: () => menu.open() });
  app.on('second-instance', () => menu.open());
  app.on('before-quit', () => settings.flush());
  powerMonitor.on('suspend', () => session.pause());
  await startBuddy({ router, registry, settings, session, openMenu: () => menu.open() });
}

if (app.requestSingleInstanceLock()) {
  app.on('window-all-closed', () => undefined);
  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', (event) => {
      if (event.url !== contents.getURL()) event.preventDefault();
    });
    contents.session.setPermissionRequestHandler((_contents, _permission, allow) => allow(false));
  });
  app
    .whenReady()
    .then(start)
    .catch((error: unknown) => {
      console.error('Startup failed', error);
      app.exit(1);
    });
} else {
  app.quit();
}
