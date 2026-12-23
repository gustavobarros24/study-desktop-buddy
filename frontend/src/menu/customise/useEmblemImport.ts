import { useRef, useState } from 'react';
import { useMessages } from '../i18n/useMessages';
import { useSettings, useSettingsClient } from '../settings/SettingsContext';
import { ImageError, MAX_FILE_MEGABYTES, prepareEmblem, type ImageProblem } from './prepareEmblem';

type Outcome =
  | { readonly kind: 'added' | 'removed'; readonly name: string }
  | { readonly kind: ImageProblem | 'save' | 'remove'; readonly name: string };

interface EmblemImport {
  readonly error: string;
  readonly notice: string;
  readonly importFile: (file: File) => Promise<void>;
  readonly remove: () => Promise<void>;
  readonly dismiss: () => void;
}

export function useEmblemImport(): EmblemImport {
  const messages = useMessages();
  const { emblem } = useSettings();
  const client = useSettingsClient();
  const latestRequest = useRef(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const importFile = async (file: File): Promise<void> => {
    const request = ++latestRequest.current;
    const finish = (kind: Outcome['kind']): void => {
      if (request === latestRequest.current) setOutcome({ kind, name: file.name });
    };
    try {
      const upload = await prepareEmblem(file);
      if (request !== latestRequest.current) return;
      await client.importEmblem(upload);
      finish('added');
    } catch (error) {
      if (!(error instanceof ImageError)) console.error('The image could not be saved', error);
      finish(error instanceof ImageError ? error.problem : 'save');
    }
  };

  const remove = async (): Promise<void> => {
    const name = emblem?.name ?? '';
    latestRequest.current += 1;
    try {
      await client.removeEmblem();
      setOutcome({ kind: 'removed', name });
    } catch (error) {
      console.error('The image could not be removed', error);
      setOutcome({ kind: 'remove', name });
    }
  };

  const describe = (): Pick<EmblemImport, 'error' | 'notice'> => {
    if (!outcome) return { error: '', notice: '' };
    switch (outcome.kind) {
      case 'added':
        return { error: '', notice: messages.imageAdded(outcome.name) };
      case 'removed':
        return { error: '', notice: messages.imageRemoved };
      default:
        return {
          error: messages.imageErrors[outcome.kind](outcome.name, MAX_FILE_MEGABYTES),
          notice: '',
        };
    }
  };

  return { ...describe(), importFile, remove, dismiss: () => setOutcome(null) };
}
