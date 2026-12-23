import { useRemoteState } from '@/bridge/useRemoteState';
import type { SlimeMood } from '@/slime/Slime';
import type { MenuApi } from '@shared/api';
import type { SessionState } from '@shared/session';
import { MotionConfig } from 'motion/react';
import { useEffect, type ReactElement } from 'react';
import { CustomiseStage } from './customise/CustomiseStage';
import { useMessages } from './i18n/useMessages';
import { SessionPanel } from './session/SessionPanel';
import { PreferencesBar } from './settings/PreferencesBar';
import { useSettings } from './settings/SettingsContext';
import { useThemeVariables } from './theme/useThemeVariables';
import { TitleBar } from './TitleBar';

function moodOf(session: SessionState): SlimeMood {
  switch (session.status) {
    case 'idle':
      return 'idle';
    case 'running':
      return session.phase === 'study' ? 'focused' : 'happy';
    case 'paused':
      return 'sleepy';
    case 'finished':
      return 'happy';
  }
}

interface MenuAppProps {
  readonly api: MenuApi;
}

export function MenuApp({ api }: MenuAppProps): ReactElement | null {
  const messages = useMessages();
  const { language, theme, slimeColor } = useSettings();
  const session = useRemoteState(api.session);
  const { ready, close } = api;
  const loaded = session !== null;
  useThemeVariables(theme, slimeColor);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = messages.windowTitle;
  }, [language, messages]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !event.defaultPrevented) close();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [close]);

  useEffect(() => {
    if (loaded) ready();
  }, [loaded, ready]);

  if (!session) return null;
  return (
    <MotionConfig reducedMotion="user">
      <main className="grid h-full grid-cols-[minmax(330px,2fr)_minmax(0,3fr)] grid-rows-[46px_minmax(0,1fr)] bg-surface compact:grid-cols-[340px_minmax(0,1fr)]">
        <section className="row-span-2 flex min-h-0 flex-col overflow-hidden bg-[radial-gradient(circle_at_50%_40%,color-mix(in_srgb,var(--slime)_24%,var(--stage)),var(--stage)_62%)]">
          <TitleBar />
          <CustomiseStage mood={moodOf(session)} />
        </section>
        <PreferencesBar onClose={close} />
        <SessionPanel session={session} controls={api.session} />
      </main>
    </MotionConfig>
  );
}
