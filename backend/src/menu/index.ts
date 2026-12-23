import { BrowserWindow, nativeTheme, screen } from 'electron';
import { MENU_CHANNELS } from '@shared/channels';
import type { Theme } from '@shared/settings';
import { z } from 'zod';
import type { IpcRouter } from '../ipc/router';
import type { SettingsStore } from '../settings/store';
import icon from '../tray/slime.ico?asset';
import type { WindowRegistry } from '../windows/registry';
import { loadRenderer, rendererPreferences } from '../windows/renderer';

const SIZE = { width: 1040, height: 640 };
const MIN_SIZE = { width: 840, height: 520 };
const BACKGROUND: Record<Theme, string> = { light: '#fbfbfe', dark: '#161926' };

export interface MenuDependencies {
  readonly router: IpcRouter;
  readonly registry: WindowRegistry;
  readonly settings: SettingsStore;
}

export interface Menu {
  open(): void;
}

function createWindow(theme: Theme): BrowserWindow {
  const available = screen.getPrimaryDisplay().workAreaSize;
  return new BrowserWindow({
    width: Math.min(SIZE.width, available.width),
    height: Math.min(SIZE.height, available.height),
    minWidth: Math.min(MIN_SIZE.width, available.width),
    minHeight: Math.min(MIN_SIZE.height, available.height),
    show: false,
    frame: false,
    maximizable: false,
    fullscreenable: false,
    backgroundColor: BACKGROUND[theme],
    icon,
    webPreferences: rendererPreferences('menu'),
  });
}

export function createMenu({ router, registry, settings }: MenuDependencies): Menu {
  let theme = settings.get().theme;
  nativeTheme.themeSource = theme;
  settings.onChange((next) => {
    if (next.theme === theme) return;
    theme = next.theme;
    nativeTheme.themeSource = theme;
    registry.get('menu')?.setBackgroundColor(BACKGROUND[theme]);
  });
  router.listen(MENU_CHANNELS.ready, ['menu'], z.undefined(), () => registry.get('menu')?.show());
  router.listen(MENU_CHANNELS.close, ['menu'], z.undefined(), () => registry.get('menu')?.close());
  return {
    open: () => {
      const existing = registry.get('menu');
      if (existing) {
        if (existing.isMinimized()) existing.restore();
        existing.show();
        return;
      }
      const window = createWindow(theme);
      registry.register('menu', window);
      loadRenderer(window, 'menu').catch((error: unknown) => {
        console.error('The menu could not be loaded', error);
      });
    },
  };
}
