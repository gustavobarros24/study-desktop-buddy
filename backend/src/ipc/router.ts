import { ipcMain, type IpcMainEvent, type IpcMainInvokeEvent } from 'electron';
import type { ZodType } from 'zod';
import type { WindowRegistry, WindowRole } from '../windows/registry';

export interface IpcRouter {
  handle<Input, Output>(
    channel: string,
    roles: readonly WindowRole[],
    schema: ZodType<Input>,
    handler: (input: Input) => Output | Promise<Output>,
  ): void;
  listen<Input>(
    channel: string,
    roles: readonly WindowRole[],
    schema: ZodType<Input>,
    listener: (input: Input) => void,
  ): void;
}

export function createIpcRouter(registry: WindowRegistry): IpcRouter {
  const isAllowed = (event: IpcMainEvent | IpcMainInvokeEvent, roles: readonly WindowRole[]) => {
    const role = registry.roleOf(event.sender);
    return (
      role !== undefined && roles.includes(role) && event.senderFrame === event.sender.mainFrame
    );
  };
  return {
    handle: (channel, roles, schema, handler) => {
      ipcMain.handle(channel, (event, input: unknown) => {
        if (!isAllowed(event, roles)) throw new Error(`Rejected sender for ${channel}`);
        return handler(schema.parse(input));
      });
    },
    listen: (channel, roles, schema, listener) => {
      ipcMain.on(channel, (event, input: unknown) => {
        if (!isAllowed(event, roles)) return;
        const parsed = schema.safeParse(input);
        if (parsed.success) listener(parsed.data);
        else console.error(`Rejected payload for ${channel}`);
      });
    },
  };
}
