import {
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { cn } from './cn';
import { clamp, parseWholeNumber, stepValue, type NumberRange } from './numberRange';

const SCRUB_THRESHOLD_PX = 3;
const MIN_PAGE_STEP = 5;

interface NumberInputProps {
  readonly value: number;
  readonly range: NumberRange;
  readonly pixelsPerUnit: number;
  readonly label: string;
  readonly describedBy: string;
  readonly className?: string;
  readonly onChange: (value: number) => void;
  readonly onValidity: (valid: boolean) => void;
}

interface Scrub {
  readonly x: number;
  readonly value: number;
  readonly moved: boolean;
}

export function NumberInput({
  value,
  range,
  pixelsPerUnit,
  label,
  describedBy,
  className,
  onChange,
  onValidity,
}: NumberInputProps): ReactElement {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const scrub = useRef<Scrub | null>(null);

  const settle = (valid: boolean): void => {
    setDraft(null);
    setInvalid(false);
    onValidity(valid);
  };

  const apply = (next: number): void => {
    onChange(clamp(next, range));
    settle(true);
  };

  const edit = (event: ChangeEvent<HTMLInputElement>): void => {
    const text = event.target.value;
    const parsed = parseWholeNumber(text);
    const valid = parsed !== null && parsed === clamp(parsed, range);
    setDraft(text);
    if (valid) onChange(parsed);
    if (!valid && !text.trim()) return;
    setInvalid(!valid);
    onValidity(valid);
  };

  const commit = (): void => {
    if (draft === null) return;
    const parsed = parseWholeNumber(draft);
    if (parsed !== null) onChange(clamp(parsed, range));
    settle(parsed !== null && parsed === clamp(parsed, range));
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>): void => {
    const pageRange = { ...range, step: Math.max(range.step, MIN_PAGE_STEP) };
    switch (event.key) {
      case 'Enter':
        commit();
        return;
      case 'Escape':
        if (draft === null) return;
        settle(true);
        break;
      case 'ArrowUp':
        apply(value + 1);
        break;
      case 'ArrowDown':
        apply(value - 1);
        break;
      case 'PageUp':
        apply(stepValue(value, pageRange, 1));
        break;
      case 'PageDown':
        apply(stepValue(value, pageRange, -1));
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  const startScrub = (event: PointerEvent<HTMLInputElement>): void => {
    if (event.button !== 0 || document.activeElement === event.currentTarget) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    scrub.current = { x: event.clientX, value, moved: false };
  };

  const moveScrub = (event: PointerEvent<HTMLInputElement>): void => {
    if (!scrub.current) return;
    const distance = event.clientX - scrub.current.x;
    if (!scrub.current.moved && Math.abs(distance) <= SCRUB_THRESHOLD_PX) return;
    scrub.current = { ...scrub.current, moved: true };
    apply(scrub.current.value + Math.round(distance / pixelsPerUnit));
  };

  const endScrub = (event: PointerEvent<HTMLInputElement>): void => {
    if (!scrub.current) return;
    const { moved } = scrub.current;
    scrub.current = null;
    if (moved) return;
    event.currentTarget.focus();
    event.currentTarget.select();
  };

  return (
    <input
      type="text"
      role="spinbutton"
      inputMode="numeric"
      autoComplete="off"
      maxLength={5}
      value={draft ?? String(value)}
      aria-label={label}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      aria-valuemin={range.min}
      aria-valuemax={range.max}
      aria-valuenow={value}
      className={cn(
        'field-sizing-content cursor-ew-resize touch-pan-y bg-transparent font-numerals tabular-nums outline-none select-text focus:cursor-text',
        className,
      )}
      onChange={edit}
      onBlur={commit}
      onKeyDown={handleKey}
      onPointerDown={startScrub}
      onPointerMove={moveScrub}
      onPointerUp={endScrub}
      onPointerCancel={() => {
        scrub.current = null;
      }}
    />
  );
}
