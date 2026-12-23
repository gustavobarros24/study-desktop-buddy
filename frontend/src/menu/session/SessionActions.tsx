import type { SessionState } from '@shared/session';
import { useRef, type MouseEvent, type ReactElement } from 'react';
import type { Messages } from '../i18n/messages';
import { useMessages } from '../i18n/useMessages';
import { Button } from '../ui/Button';
import { isActive } from './timeline';

export interface SessionCommands {
  readonly start: () => void;
  readonly pause: () => void;
  readonly resume: () => void;
  readonly stop: () => void;
}

interface PrimaryAction {
  readonly label: string;
  readonly run: () => void;
}

function primaryAction(
  { status }: SessionState,
  messages: Messages,
  { start, pause, resume, stop }: SessionCommands,
): PrimaryAction {
  switch (status) {
    case 'idle':
      return { label: messages.start, run: start };
    case 'running':
      return { label: messages.pause, run: pause };
    case 'paused':
      return { label: messages.resume, run: resume };
    case 'finished':
      return { label: messages.again, run: stop };
  }
}

interface SessionActionsProps {
  readonly session: SessionState;
  readonly commands: SessionCommands;
}

export function SessionActions({ session, commands }: SessionActionsProps): ReactElement {
  const messages = useMessages();
  const primary = useRef<HTMLButtonElement>(null);
  const active = isActive(session);
  const { label, run } = primaryAction(session, messages, commands);

  const stopAndRefocus = (): void => {
    commands.stop();
    primary.current?.focus();
  };

  const runOnce = (event: MouseEvent): void => {
    if (session.status !== 'running' || event.detail < 2) run();
  };

  return (
    <div className="ml-auto flex gap-2">
      {active && (
        <Button key="stop" variant="quiet" size="large" onClick={stopAndRefocus}>
          {messages.stop}
        </Button>
      )}
      <Button
        key="primary"
        ref={primary}
        variant="primary"
        size="large"
        className="px-[22px]"
        onClick={runOnce}
      >
        {label}
      </Button>
    </div>
  );
}
