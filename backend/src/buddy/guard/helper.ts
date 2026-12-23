import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { DISTRACTIONS } from './distractions';
import { helperMessageSchema, type Sighting } from './messages';

const HELPER_PATH = join(import.meta.dirname, '../native/study-guard.exe');
const EXIT_GRACE_MS = 2000;

export interface HelperEvents {
  readonly onSighting: (sighting: Sighting) => void;
  readonly onGone: (id: number, closed: boolean) => void;
  readonly onLost: (reason: string) => void;
}

export interface GuardHelper {
  close(id: number): void;
  stop(): void;
}

function parseLine(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
}

export function startGuardHelper({ onSighting, onGone, onLost }: HelperEvents): GuardHelper {
  const child = spawn(HELPER_PATH, [], {
    stdio: ['pipe', 'pipe', 'inherit'],
    windowsHide: true,
  });
  let active = true;

  const lose = (reason: string): void => {
    if (!active) return;
    active = false;
    onLost(reason);
  };

  const send = (message: object): void => {
    child.stdin.write(`${JSON.stringify(message)}\n`);
  };

  const receive = (line: string): void => {
    if (!active) return;
    const message = helperMessageSchema.safeParse(parseLine(line));
    if (!message.success) {
      console.error('The study guard helper sent an unreadable message');
      return;
    }
    if (message.data.type === 'sighting') onSighting(message.data);
    else if (message.data.type === 'gone') onGone(message.data.id, message.data.closed);
  };

  child.on('error', (error) => lose(error.message));
  child.on('exit', (code) => lose(`exit code ${code ?? 'unknown'}`));
  child.stdin.on('error', (error) => lose(error.message));
  createInterface({ input: child.stdout }).on('line', receive);
  send({ type: 'watch', services: DISTRACTIONS });

  return {
    close: (id) => {
      if (active) send({ type: 'close', id });
    },
    stop: () => {
      active = false;
      child.stdin.end();
      const forced = setTimeout(() => child.kill(), EXIT_GRACE_MS);
      child.once('exit', () => clearTimeout(forced));
    },
  };
}
