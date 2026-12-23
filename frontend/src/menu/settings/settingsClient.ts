import type { SettingsEditor, Unsubscribe } from '@shared/api';
import type { EmblemPlacement, EmblemUpload, Preferences, Settings } from '@shared/settings';

interface PlacementEdit {
  readonly url: string;
  readonly placement: EmblemPlacement;
}

interface Edits {
  readonly preferences: Partial<Preferences>;
  readonly placement: PlacementEdit | null;
}

export interface SettingsClient {
  readonly getSnapshot: () => Settings | null;
  readonly subscribe: (listener: () => void) => Unsubscribe;
  readonly update: (patch: Partial<Preferences>) => void;
  readonly placeEmblem: (placement: EmblemPlacement) => void;
  readonly importEmblem: (upload: EmblemUpload) => Promise<void>;
  readonly removeEmblem: () => Promise<void>;
}

const NO_EDITS: Edits = { preferences: {}, placement: null };

function applyEdits(settings: Settings, { preferences, placement }: Edits): Settings {
  const { emblem } = settings;
  return {
    ...settings,
    ...preferences,
    emblem:
      emblem && placement?.url === emblem.url
        ? { ...emblem, placement: placement.placement }
        : emblem,
  };
}

export function createSettingsClient(api: SettingsEditor): SettingsClient {
  const listeners = new Set<() => void>();
  let confirmed: Settings | null = null;
  let sending = NO_EDITS;
  let queued = NO_EDITS;
  let snapshot: Settings | null = null;

  const refresh = (): void => {
    snapshot = confirmed && applyEdits(applyEdits(confirmed, sending), queued);
    for (const listener of [...listeners]) listener();
  };

  const receive = (settings: Settings): void => {
    confirmed = settings;
    refresh();
  };

  const send = async ({ preferences, placement }: Edits): Promise<void> => {
    if (Object.keys(preferences).length > 0) await api.update(preferences);
    if (placement && confirmed?.emblem?.url === placement.url) {
      await api.placeEmblem(placement.placement);
    }
  };

  const flush = async (): Promise<void> => {
    if (sending !== NO_EDITS) return;
    while (queued !== NO_EDITS) {
      sending = queued;
      queued = NO_EDITS;
      try {
        await send(sending);
        confirmed = confirmed && applyEdits(confirmed, sending);
      } catch (error) {
        console.error('Settings could not be updated', error);
      }
      sending = NO_EDITS;
      refresh();
    }
  };

  const enqueue = (edits: Edits): void => {
    queued = edits;
    refresh();
    void flush();
  };

  api.onChange(receive);
  api
    .get()
    .then((settings) => {
      if (!confirmed) receive(settings);
    })
    .catch((error: unknown) => console.error('Settings could not be read', error));

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update: (patch) => enqueue({ ...queued, preferences: { ...queued.preferences, ...patch } }),
    placeEmblem: (placement) => {
      const url = snapshot?.emblem?.url;
      if (url) enqueue({ ...queued, placement: { url, placement } });
    },
    importEmblem: (upload) => api.importEmblem(upload),
    removeEmblem: () => api.removeEmblem(),
  };
}
