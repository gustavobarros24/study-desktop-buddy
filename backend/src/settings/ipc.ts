import { SETTINGS_CHANNELS } from '@shared/channels';
import { z } from 'zod';
import type { IpcRouter } from '../ipc/router';
import type { WindowRegistry } from '../windows/registry';
import { emblemUploadSchema, placementSchema, preferencesPatchSchema } from './schema';
import type { SettingsStore } from './store';

export function registerSettingsIpc(
  router: IpcRouter,
  registry: WindowRegistry,
  settings: SettingsStore,
): void {
  router.handle(SETTINGS_CHANNELS.get, ['buddy', 'menu'], z.undefined(), () => settings.get());
  router.handle(SETTINGS_CHANNELS.update, ['menu'], preferencesPatchSchema, (patch) =>
    settings.update(patch),
  );
  router.handle(SETTINGS_CHANNELS.importEmblem, ['menu'], emblemUploadSchema, (upload) =>
    settings.importEmblem(upload),
  );
  router.handle(SETTINGS_CHANNELS.placeEmblem, ['menu'], placementSchema, (placement) =>
    settings.placeEmblem(placement),
  );
  router.handle(SETTINGS_CHANNELS.removeEmblem, ['menu'], z.undefined(), () =>
    settings.removeEmblem(),
  );
  settings.onChange((value) => registry.broadcast(SETTINGS_CHANNELS.changed, value));
}
