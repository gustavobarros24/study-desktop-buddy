import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function writeFileAtomically(filePath: string, data: string | Uint8Array): void {
  const temporary = `${filePath}.tmp`;
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(temporary, data, { flush: true });
  renameSync(temporary, filePath);
}
