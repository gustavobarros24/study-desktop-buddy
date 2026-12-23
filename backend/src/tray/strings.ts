import type { Language } from '@shared/settings';

interface TrayStrings {
  readonly open: string;
  readonly quit: string;
}

export const TRAY_STRINGS: Record<Language, TrayStrings> = {
  'pt-PT': { open: 'Abrir o menu do Buddy', quit: 'Sair' },
  'en-US': { open: 'Open the Buddy menu', quit: 'Quit' },
};
