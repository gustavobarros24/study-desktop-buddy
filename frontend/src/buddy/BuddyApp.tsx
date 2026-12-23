import { useEffect, useEffectEvent, useRef, type ReactElement } from 'react';
import { useRemoteState } from '@/bridge/useRemoteState';
import { SlimeFigure } from '@/slime/SlimeFigure';
import { Balloon } from './Balloon';
import { startBuddy, type BuddyElements, type BuddyInputs, type RunningBuddy } from './startBuddy';

const { buddyApi } = window;

function requireElement<T extends Element>(root: Element, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing buddy element ${selector}`);
  return element;
}

function collectElements(
  container: HTMLDivElement,
  figure: SVGSVGElement,
  balloon: HTMLDivElement,
): BuddyElements {
  return {
    container,
    figure,
    balloon: {
      root: balloon,
      shout: requireElement(balloon, '.balloon-shout'),
      text: requireElement(balloon, '.balloon-text'),
      outlines: [...balloon.querySelectorAll('path')],
    },
  };
}

function LiveBuddy(inputs: BuddyInputs): ReactElement {
  const { settings, session, guard, stage } = inputs;
  const container = useRef<HTMLDivElement>(null);
  const figure = useRef<SVGSVGElement>(null);
  const balloon = useRef<HTMLDivElement>(null);
  const buddy = useRef<RunningBuddy>(null);

  const start = useEffectEvent((elements: BuddyElements) =>
    startBuddy(elements, buddyApi, { settings, session, guard, stage }),
  );

  useEffect(() => {
    if (!container.current || !figure.current || !balloon.current) return;
    const running = start(collectElements(container.current, figure.current, balloon.current));
    buddy.current = running;
    return () => {
      running.stop();
      buddy.current = null;
    };
  }, []);

  useEffect(() => {
    buddy.current?.update({ settings, session, guard, stage });
  }, [settings, session, guard, stage]);

  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);

  return (
    <>
      <div ref={container} className="buddy">
        <SlimeFigure ref={figure} color={settings.slimeColor} emblem={settings.emblem} />
      </div>
      <Balloon ref={balloon} color={settings.slimeColor} />
    </>
  );
}

export function BuddyApp(): ReactElement | null {
  const settings = useRemoteState(buddyApi.settings);
  const session = useRemoteState(buddyApi.session);
  const guard = useRemoteState(buddyApi.guard);
  const stage = useRemoteState(buddyApi.stage);
  if (!settings || !session || !guard || !stage) return null;
  return <LiveBuddy settings={settings} session={session} guard={guard} stage={stage} />;
}
