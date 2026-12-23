import { app, Menu, Tray } from 'electron';
import type { SettingsStore } from '../settings/store';
import icon from './slime.ico?asset';
import { TRAY_STRINGS } from './strings';

export interface TrayDependencies {
  readonly settings: SettingsStore;
  readonly openMenu: () => void;
}

export function createTray({ settings, openMenu }: TrayDependencies): void {
  const tray = new Tray(icon);
  let language = settings.get().language;

  const translate = (): void => {
    const { open, quit } = TRAY_STRINGS[language];
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: open, click: openMenu },
        { type: 'separator' },
        { label: quit, click: () => app.quit() },
      ]),
    );
  };

  tray.setToolTip('Study Desktop Buddy');
  tray.on('click', openMenu);
  translate();
  settings.onChange((next) => {
    if (next.language === language) return;
    language = next.language;
    translate();
  });
}
