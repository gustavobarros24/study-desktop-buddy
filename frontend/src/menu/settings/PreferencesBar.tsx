import type { Language, Theme } from '@shared/settings';
import { Moon, Sun, X } from 'lucide-react';
import type { ReactElement } from 'react';
import { useMessages } from '../i18n/useMessages';
import { Button } from '../ui/Button';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useSettings, useSettingsClient } from './SettingsContext';

const LANGUAGES: readonly { value: Language; label: string; content: string }[] = [
  { value: 'pt-PT', label: 'Português (Portugal)', content: 'PT-PT' },
  { value: 'en-US', label: 'English (US)', content: 'EN-US' },
];

interface PreferencesBarProps {
  readonly onClose: () => void;
}

export function PreferencesBar({ onClose }: PreferencesBarProps): ReactElement {
  const messages = useMessages();
  const { language, theme } = useSettings();
  const client = useSettingsClient();
  const themes: readonly { value: Theme; label: string; content: ReactElement }[] = [
    { value: 'light', label: messages.lightMode, content: <Sun aria-hidden="true" /> },
    { value: 'dark', label: messages.darkMode, content: <Moon aria-hidden="true" /> },
  ];
  return (
    <div className="window-drag flex h-[46px] items-center justify-end gap-3.5 pr-2 pl-7">
      <div className="window-no-drag">
        <SegmentedControl
          label={messages.language}
          value={language}
          options={LANGUAGES}
          onChange={(value) => client.update({ language: value })}
        />
      </div>
      <div className="window-no-drag">
        <SegmentedControl
          label={messages.appearance}
          value={theme}
          options={themes}
          onChange={(value) => client.update({ theme: value })}
        />
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="window-no-drag"
        aria-label={messages.close}
        title={messages.close}
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}
