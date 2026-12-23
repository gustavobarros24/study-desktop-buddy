import type { Settings } from '@shared/settings';
import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { SettingsClient } from './settingsClient';

interface SettingsContextValue {
  readonly settings: Settings;
  readonly client: SettingsClient;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

interface SettingsProviderProps {
  readonly client: SettingsClient;
  readonly children: ReactNode;
}

export function SettingsProvider({ client, children }: SettingsProviderProps): ReactElement | null {
  const settings = useSyncExternalStore(client.subscribe, client.getSnapshot);
  if (!settings) return null;
  return <SettingsContext value={{ settings, client }}>{children}</SettingsContext>;
}

function useSettingsContext(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('Missing SettingsProvider');
  return value;
}

export const useSettings = (): Settings => useSettingsContext().settings;

export const useSettingsClient = (): SettingsClient => useSettingsContext().client;
