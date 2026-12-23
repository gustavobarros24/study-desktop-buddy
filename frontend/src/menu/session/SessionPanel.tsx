import type { SessionControls } from '@shared/api';
import type { SessionState } from '@shared/session';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactElement } from 'react';
import type { Messages } from '../i18n/messages';
import { useMessages } from '../i18n/useMessages';
import { useSettings } from '../settings/SettingsContext';
import { formatClock, formatDuration, formatRemaining } from './format';
import { describeStage, LiveStage } from './LiveStage';
import { PlanSentence } from './PlanSentence';
import { SessionActions, type SessionCommands } from './SessionActions';
import { SessionCurve } from './SessionCurve';
import { buildSegments, isActive, measureProgress, totalMinutes } from './timeline';
import { useNow } from './useNow';

const COUNTDOWN_TICK_MS = 250;
const CLOCK_TICK_MS = 1000;
const MINUTE_MS = 60_000;

function describeStatus(messages: Messages, session: SessionState): string {
  if (isActive(session)) return describeStage(messages, session);
  return session.status === 'finished' ? messages.finished : '';
}

interface SessionPanelProps {
  readonly session: SessionState;
  readonly controls: SessionControls;
}

export function SessionPanel({ session, controls }: SessionPanelProps): ReactElement {
  const messages = useMessages();
  const settings = useSettings();
  const now = useNow(session.status === 'running' ? COUNTDOWN_TICK_MS : CLOCK_TICK_MS);
  const [failed, setFailed] = useState(false);

  const plan = session.status === 'idle' ? settings.plan : session.plan;
  const segments = buildSegments(plan);
  const progress = isActive(session) ? measureProgress(session, segments, now) : null;
  const total = totalMinutes(segments);
  const studied = formatDuration(totalMinutes(segments, 'study'));
  const rest = totalMinutes(segments, 'break');
  const end = now + total * MINUTE_MS;

  const run = (command: () => Promise<void>) => (): void => {
    setFailed(false);
    command().catch((error: unknown) => {
      console.error('The session command failed', error);
      setFailed(true);
    });
  };
  const commands: SessionCommands = {
    start: run(() => controls.start(settings.plan)),
    pause: run(() => controls.pause()),
    resume: run(() => controls.resume()),
    stop: run(() => controls.stop()),
  };

  const renderStage = (): ReactElement => {
    if (isActive(session) && progress) {
      return <LiveStage session={session} segments={segments} progress={progress} />;
    }
    if (session.status !== 'finished') return <PlanSentence />;
    return (
      <>
        <p className="mb-2.5 text-[44px] leading-[1.15] font-[350] tracking-[-.025em]">
          {messages.finished}
        </p>
        <p className="text-[15px] text-muted">{messages.finishedDetail(studied)}</p>
      </>
    );
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto px-[clamp(28px,4.15vw,44px)] pt-3.5 pb-[26px] [scrollbar-color:var(--line)_transparent] [scrollbar-width:thin] short:pb-[18px]">
      <div className="grid min-h-[220px] flex-[1_0_auto] items-center short:min-h-[196px]">
        <AnimatePresence initial={false}>
          <motion.div
            key={progress ? 'live' : session.status}
            className="[grid-area:1/1]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.22 } }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
          >
            {renderStage()}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-2.5 shrink-0">
        <SessionCurve
          segments={segments}
          progress={progress}
          label={messages.sequence(plan.rounds, plan.studyMinutes, plan.breakMinutes)}
        />
        <div className="mt-1.5 flex min-h-[18px] justify-between text-[13px] text-muted tabular-nums">
          {session.status === 'idle' && (
            <>
              <span>{formatClock(now, settings.language)}</span>
              <span>
                {messages.endsAt(
                  formatClock(end, settings.language),
                  new Date(end).getHours(),
                  new Date(end).toDateString() !== new Date(now).toDateString(),
                )}
              </span>
            </>
          )}
          {progress && (
            <span className="ml-auto">
              {messages.sessionLeft(formatRemaining(progress.sessionLeftMs))}
            </span>
          )}
        </div>
      </div>
      <div className="mt-5 flex min-h-[52px] shrink-0 items-center justify-between gap-5 short:mt-3">
        <p>
          <strong className="block font-numerals text-[27px] leading-[1.15] font-normal">
            {formatDuration(total)}
          </strong>
          <span className="text-[13px] text-muted">
            {messages.breakdown(studied, rest ? formatDuration(rest) : null)}
          </span>
        </p>
        <SessionActions session={session} commands={commands} />
      </div>
      <p
        role="alert"
        className="mt-2 text-right text-[13px] font-semibold text-danger empty:hidden"
      >
        {failed && messages.commandFailed}
      </p>
      <p className="sr-only" aria-live="polite">
        {describeStatus(messages, session)}
      </p>
    </div>
  );
}
