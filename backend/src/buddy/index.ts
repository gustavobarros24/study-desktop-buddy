import { GUARD_CHANNELS, STAGE_CHANNELS } from '@shared/buddy';
import { MENU_CHANNELS } from '@shared/channels';
import { z } from 'zod';
import type { IpcRouter } from '../ipc/router';
import type { SessionService } from '../session/service';
import type { SettingsStore } from '../settings/store';
import type { WindowRegistry } from '../windows/registry';
import { loadRenderer } from '../windows/renderer';
import { startGuardService } from './guard/service';
import { createOverlay, locateOnStage } from './overlay';

export interface BuddyDependencies {
  readonly router: IpcRouter;
  readonly registry: WindowRegistry;
  readonly settings: SettingsStore;
  readonly session: SessionService;
  readonly openMenu: () => void;
}

export async function startBuddy(dependencies: BuddyDependencies): Promise<void> {
  const { router, registry, session, openMenu } = dependencies;
  const overlay = createOverlay();
  const guard = startGuardService(session, locateOnStage);
  registry.register('buddy', overlay.window);

  const send = (channel: string, payload: unknown): void =>
    registry.get('buddy')?.webContents.send(channel, payload);

  router.listen(MENU_CHANNELS.open, ['buddy'], z.undefined(), openMenu);
  router.handle(STAGE_CHANNELS.get, ['buddy'], z.undefined(), () => overlay.getStage());
  router.handle(STAGE_CHANNELS.moveTo, ['buddy'], z.number(), (id) => overlay.moveTo(id));
  router.listen(STAGE_CHANNELS.setInteractive, ['buddy'], z.boolean(), (interactive) =>
    overlay.setInteractive(interactive),
  );
  router.handle(GUARD_CHANNELS.get, ['buddy'], z.undefined(), () => guard.get());
  router.listen(GUARD_CHANNELS.confirmWarning, ['buddy'], z.number(), (id) =>
    guard.confirmWarning(id),
  );
  overlay.onStageChange((stage) => send(STAGE_CHANNELS.changed, stage));
  guard.onChange((state) => send(GUARD_CHANNELS.changed, state));

  overlay.window.once('ready-to-show', () => overlay.window.showInactive());
  await loadRenderer(overlay.window, 'buddy');
}
