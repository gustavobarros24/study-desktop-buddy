import { SESSION_CHANNELS } from '@shared/channels';
import { z } from 'zod';
import type { IpcRouter } from '../ipc/router';
import { planSchema } from '../settings/schema';
import type { WindowRegistry } from '../windows/registry';
import type { SessionService } from './service';

export function registerSessionIpc(
  router: IpcRouter,
  registry: WindowRegistry,
  session: SessionService,
): void {
  router.handle(SESSION_CHANNELS.get, ['buddy', 'menu'], z.undefined(), () => session.get());
  router.handle(SESSION_CHANNELS.start, ['menu'], planSchema, (plan) => session.start(plan));
  router.handle(SESSION_CHANNELS.pause, ['menu'], z.undefined(), () => session.pause());
  router.handle(SESSION_CHANNELS.resume, ['menu'], z.undefined(), () => session.resume());
  router.handle(SESSION_CHANNELS.stop, ['menu'], z.undefined(), () => session.stop());
  session.onChange((state) => registry.broadcast(SESSION_CHANNELS.changed, state));
}
