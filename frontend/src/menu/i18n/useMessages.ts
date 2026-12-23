import type { Language } from '@shared/settings';
import { useSettings } from '../settings/SettingsContext';
import { enUS } from './enUS';
import type { Messages } from './messages';
import { ptPT } from './ptPT';

const MESSAGES: Record<Language, Messages> = { 'pt-PT': ptPT, 'en-US': enUS };

export const useMessages = (): Messages => MESSAGES[useSettings().language];
