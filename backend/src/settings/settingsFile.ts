import { readFileSync } from 'node:fs';
import { DEFAULT_PREFERENCES } from '@shared/settings';
import { writeFileAtomically } from './atomicFile';
import { storedSettingsSchema, type StoredSettings } from './schema';

export interface SettingsFile {
  load(): StoredSettings;
  save(settings: StoredSettings): void;
}

export function createSettingsFile(filePath: string): SettingsFile {
  return {
    load: () => {
      try {
        return storedSettingsSchema.parse(JSON.parse(readFileSync(filePath, 'utf8')));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          console.error('Settings could not be read, using defaults', error);
        }
        return { ...DEFAULT_PREFERENCES, emblem: null };
      }
    },
    save: (settings) => writeFileAtomically(filePath, JSON.stringify(settings, null, 2)),
  };
}
