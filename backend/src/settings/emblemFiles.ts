import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { writeFileAtomically } from './atomicFile';
import { isPng } from './png';

export const EMBLEM_FILE_PATTERN = /^emblem-[0-9a-f-]{36}\.png$/;
const OWNED_FILE_PATTERN = /^emblem-[0-9a-f-]{36}\.png(\.tmp)?$/;

export interface EmblemFiles {
  write(png: Uint8Array): string;
  read(file: string): Promise<Uint8Array<ArrayBuffer>>;
  isUsable(file: string): boolean;
  keepOnly(file: string | undefined): void;
}

export function createEmblemFiles(directory: string): EmblemFiles {
  return {
    write: (png) => {
      const file = `emblem-${randomUUID()}.png`;
      writeFileAtomically(join(directory, file), png);
      return file;
    },
    read: async (file) => new Uint8Array(await readFile(join(directory, file))),
    isUsable: (file) => {
      try {
        return isPng(readFileSync(join(directory, file)));
      } catch {
        return false;
      }
    },
    keepOnly: (kept) => {
      try {
        for (const file of readdirSync(directory)) {
          if (file !== kept && OWNED_FILE_PATTERN.test(file)) rmSync(join(directory, file));
        }
      } catch (error) {
        console.error('Unused images could not be removed', error);
      }
    },
  };
}
