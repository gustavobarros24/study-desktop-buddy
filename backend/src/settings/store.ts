import { join } from 'node:path';
import type { SettingsReader } from '@shared/api';
import {
  DEFAULT_PLACEMENT,
  EMBLEM_LIMITS,
  type EmblemPlacement,
  type EmblemUpload,
  type Preferences,
  type Settings,
} from '@shared/settings';
import { createEmitter } from '../emitter';
import { createEmblemFiles } from './emblemFiles';
import type { StoredEmblem, StoredSettings } from './schema';
import { createSettingsFile } from './settingsFile';

const SAVE_DELAY_MS = 250;

export const EMBLEM_SCHEME = 'buddy-asset';

export interface SettingsStore {
  get(): Settings;
  update(patch: Partial<Preferences>): void;
  importEmblem(upload: EmblemUpload): void;
  placeEmblem(placement: EmblemPlacement): void;
  removeEmblem(): void;
  readEmblem(url: string): Promise<Uint8Array<ArrayBuffer> | null>;
  onChange: SettingsReader['onChange'];
  flush(): void;
}

const emblemUrl = ({ file }: StoredEmblem): string => `${EMBLEM_SCHEME}://emblem/${file}`;

function present({ emblem, ...preferences }: StoredSettings): Settings {
  if (!emblem) return { ...preferences, emblem: null };
  const { name, ratio, placement } = emblem;
  return { ...preferences, emblem: { url: emblemUrl(emblem), name, ratio, placement } };
}

function initialPlacement(ratio: number): EmblemPlacement {
  const size = Math.round(DEFAULT_PLACEMENT.size * Math.min(1, ratio));
  return { ...DEFAULT_PLACEMENT, size: Math.max(EMBLEM_LIMITS.size.min, size) };
}

export function createSettingsStore(directory: string): SettingsStore {
  const settingsFile = createSettingsFile(join(directory, 'settings.json'));
  const emblemFiles = createEmblemFiles(directory);
  const changes = createEmitter<Settings>();
  let timer: NodeJS.Timeout | undefined;
  let stored = settingsFile.load();
  if (stored.emblem && !emblemFiles.isUsable(stored.emblem.file)) {
    console.error('The stored image is missing or damaged and was discarded');
    stored = { ...stored, emblem: null };
  }
  emblemFiles.keepOnly(stored.emblem?.file);
  let settings = present(stored);

  const cancelSave = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };

  const flush = (): void => {
    if (!timer) return;
    cancelSave();
    try {
      settingsFile.save(stored);
    } catch (error) {
      console.error('Settings could not be saved', error);
    }
  };

  const publish = (next: StoredSettings): void => {
    stored = next;
    settings = present(stored);
    changes.emit(settings);
  };

  const change = (next: StoredSettings): void => {
    cancelSave();
    timer = setTimeout(flush, SAVE_DELAY_MS);
    publish(next);
  };

  const replaceEmblem = (emblem: StoredEmblem | null): void => {
    const next = { ...stored, emblem };
    try {
      settingsFile.save(next);
    } catch (error) {
      emblemFiles.keepOnly(stored.emblem?.file);
      throw error;
    }
    cancelSave();
    emblemFiles.keepOnly(emblem?.file);
    publish(next);
  };

  return {
    get: () => settings,
    update: (patch) => change({ ...stored, ...patch }),
    importEmblem: ({ name, ratio, png }) =>
      replaceEmblem({
        file: emblemFiles.write(png),
        name,
        ratio,
        placement: initialPlacement(ratio),
      }),
    placeEmblem: (placement) => {
      if (stored.emblem) change({ ...stored, emblem: { ...stored.emblem, placement } });
    },
    removeEmblem: () => {
      if (stored.emblem) replaceEmblem(null);
    },
    readEmblem: async (url) => {
      const { emblem } = stored;
      return emblem && emblemUrl(emblem) === url ? emblemFiles.read(emblem.file) : null;
    },
    onChange: changes.subscribe,
    flush,
  };
}
