import {
  useEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

const REPEAT_DELAY_MS = 420;
const REPEAT_INTERVAL_MS = 90;

interface RepeatButtonProps {
  readonly exhausted: boolean;
  readonly className: string;
  readonly children: ReactNode;
  readonly onStep: () => void;
}

export function RepeatButton({
  exhausted,
  className,
  children,
  onStep,
}: RepeatButtonProps): ReactElement {
  const latestStep = useRef(onStep);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    latestStep.current = onStep;
  }, [onStep]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const repeat = (delay: number): void => {
    timer.current = window.setTimeout(() => {
      latestStep.current();
      repeat(REPEAT_INTERVAL_MS);
    }, delay);
  };

  const start = (event: PointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    window.clearTimeout(timer.current);
    onStep();
    repeat(REPEAT_DELAY_MS);
  };

  const stop = (): void => window.clearTimeout(timer.current);

  const click = (event: MouseEvent): void => {
    if (event.detail === 0) onStep();
  };

  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      aria-disabled={exhausted}
      className={className}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onClick={click}
    >
      {children}
    </button>
  );
}
