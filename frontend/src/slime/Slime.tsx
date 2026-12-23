import type { Emblem } from '@shared/settings';
import { useEffect, useEffectEvent, useRef, type ReactElement } from 'react';
import { startAnimationLoop, type AnimationLoop } from './animationLoop';
import { SlimeCharacter, STILL } from './character';
import type { SlimeMood } from './expressions';
import { createSlimePainter } from './painter';
import { SlimeFigure } from './SlimeFigure';

export type { SlimeMood } from './expressions';

const LIVELY_ENERGY = 30;

export interface SlimeProps {
  readonly color: string;
  readonly mood: SlimeMood;
  readonly emblem: Emblem | null;
  readonly className?: string;
}

interface Animation {
  readonly character: SlimeCharacter;
  readonly loop: AnimationLoop;
}

export function Slime({ color, mood, emblem, className }: SlimeProps): ReactElement {
  const figure = useRef<SVGSVGElement>(null);
  const animation = useRef<Animation>(null);
  const hasEmblem = emblem !== null;

  const createCharacter = useEffectEvent(() => new SlimeCharacter(mood, hasEmblem));

  useEffect(() => {
    if (!figure.current) return;
    const character = createCharacter();
    const painter = createSlimePainter(figure.current, character);
    const loop = startAnimationLoop({
      get pace() {
        if (character.body.energy > LIVELY_ENERGY) return 'active';
        return character.isStill ? 'still' : 'calm';
      },
      step: (dt) => character.step(dt, STILL),
      render: (alpha) => painter.paint(alpha, 0),
      stir: () => character.stir(),
    });
    painter.paint(1, 0);
    animation.current = { character, loop };
    return () => {
      loop.stop();
      animation.current = null;
    };
  }, []);

  useEffect(() => {
    if (!animation.current) return;
    const { character, loop } = animation.current;
    character.setMood(mood);
    character.hasEmblem = hasEmblem;
    character.wake();
    loop.wake();
  }, [mood, hasEmblem]);

  return <SlimeFigure ref={figure} color={color} emblem={emblem} className={className} />;
}
