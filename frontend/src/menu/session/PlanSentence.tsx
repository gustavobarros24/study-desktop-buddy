import { PLAN_LIMITS, type StudyPlan } from '@shared/settings';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useId, type ReactElement } from 'react';
import { useMessages } from '../i18n/useMessages';
import { useSettings, useSettingsClient } from '../settings/SettingsContext';
import { cn } from '../ui/cn';
import { NumberInput } from '../ui/NumberInput';
import { stepValue, type NumberRange } from '../ui/numberRange';
import { RepeatButton } from '../ui/RepeatButton';
import { useRangeNotice } from '../ui/useRangeNotice';

type PlanField = keyof StudyPlan;

const FIELDS: Record<PlanField, { range: NumberRange; pixelsPerUnit: number }> = {
  studyMinutes: { range: { ...PLAN_LIMITS.studyMinutes, step: 5 }, pixelsPerUnit: 6 },
  breakMinutes: { range: { ...PLAN_LIMITS.breakMinutes, step: 1 }, pixelsPerUnit: 6 },
  rounds: { range: { ...PLAN_LIMITS.rounds, step: 1 }, pixelsPerUnit: 22 },
};

const NUDGE_CLASSES =
  'grid h-[18px] w-6 cursor-pointer place-items-center rounded-sm text-muted hover:bg-field hover:text-ink aria-disabled:cursor-default aria-disabled:opacity-35 [&_svg]:size-3.5 [&_svg]:stroke-[2.2px]';

export function PlanSentence(): ReactElement {
  const messages = useMessages();
  const { plan } = useSettings();
  const client = useSettingsClient();
  const { field: invalidField, report } = useRangeNotice<PlanField>();
  const hintId = useId();
  const labels: Record<PlanField, string> = {
    studyMinutes: messages.studyField,
    breakMinutes: messages.breakField,
    rounds: messages.roundsField,
  };

  const renderField = (field: PlanField): ReactElement => {
    const { range, pixelsPerUnit } = FIELDS[field];
    const value = plan[field];
    const change = (next: number): void => client.update({ plan: { ...plan, [field]: next } });
    const step = (direction: 1 | -1) => (): void => {
      change(stepValue(value, range, direction));
      report(field, true);
    };
    return (
      <span className="mr-[.16em] ml-[.04em] inline-flex items-center border-b-2 border-accent-strong align-baseline leading-[1.18] focus-within:rounded-t-md focus-within:bg-accent-soft has-aria-invalid:border-danger">
        <NumberInput
          value={value}
          range={range}
          pixelsPerUnit={pixelsPerUnit}
          label={labels[field]}
          describedBy={hintId}
          className="h-[1.12em] max-w-[4.2ch] min-w-[1.2ch] text-center text-[1.24em] leading-[1.1] text-accent-strong focus:text-ink"
          onChange={change}
          onValidity={(valid) => report(field, valid)}
        />
        <span className="ml-0.5 grid">
          <RepeatButton exhausted={value === range.max} className={NUDGE_CLASSES} onStep={step(1)}>
            <ChevronUp />
          </RepeatButton>
          <RepeatButton exhausted={value === range.min} className={NUDGE_CLASSES} onStep={step(-1)}>
            <ChevronDown />
          </RepeatButton>
        </span>
      </span>
    );
  };

  const invalidRange = invalidField && FIELDS[invalidField].range;

  return (
    <>
      <p className="text-[clamp(27px,2.8vw,33px)] leading-[1.62] font-[350] tracking-[-.012em]">
        <span className="whitespace-nowrap">
          {messages.sentenceStudy} {renderField('studyMinutes')}
          {messages.sentenceStudyUnit}
        </span>{' '}
        <span className={cn('transition-colors duration-200', plan.rounds === 1 && 'text-muted')}>
          {messages.sentenceBreak}{' '}
          <span className="whitespace-nowrap">
            {renderField('breakMinutes')}
            {messages.sentenceBreakUnit}
          </span>
        </span>{' '}
        <span className="whitespace-nowrap">
          {messages.sentenceRounds} {renderField('rounds')}
          {messages.sentenceRoundsUnit(plan.rounds)}
        </span>
      </p>
      <p
        id={hintId}
        role="status"
        className={cn(
          'mt-3 min-h-5 text-[13px] text-muted',
          invalidRange && 'font-semibold text-danger',
        )}
      >
        {invalidRange ? messages.range(invalidRange.min, invalidRange.max) : messages.scrubHint}
      </p>
    </>
  );
}
