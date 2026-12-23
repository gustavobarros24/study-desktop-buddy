import type { ReactElement } from 'react';
import type { Messages } from '../i18n/messages';
import { useMessages } from '../i18n/useMessages';
import { formatCountdown } from './format';
import type { ActiveSession, Progress, Segment } from './timeline';

export function describeStage(messages: Messages, session: ActiveSession): string {
  return session.status === 'paused'
    ? messages.paused
    : messages.phase(session.phase, session.round, session.plan.rounds);
}

function describeNext(messages: Messages, next: Segment | undefined): string {
  if (!next) return messages.lastRound;
  return next.phase === 'study'
    ? messages.nextStudy(next.minutes)
    : messages.nextBreak(next.minutes);
}

interface LiveStageProps {
  readonly session: ActiveSession;
  readonly segments: readonly Segment[];
  readonly progress: Progress;
}

export function LiveStage({ session, segments, progress }: LiveStageProps): ReactElement {
  const messages = useMessages();
  return (
    <>
      <p className="text-[21px] font-medium">{describeStage(messages, session)}</p>
      <p
        role="timer"
        aria-label={messages.timeLeft}
        className="mt-1.5 mb-2 ml-[-.04em] font-numerals text-[clamp(96px,11.4vw,132px)] leading-none font-light tracking-[-.02em] tabular-nums"
      >
        {formatCountdown(progress.phaseLeftMs)}
      </p>
      <p className="text-[15px] text-muted">
        {describeNext(messages, segments[progress.index + 1])}
      </p>
    </>
  );
}
