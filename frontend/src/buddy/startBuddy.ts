import type { BuddyApi, GuardState, Stage } from '@shared/buddy';
import type { SessionState } from '@shared/session';
import type { Settings } from '@shared/settings';
import { startAnimationLoop } from '@/slime/animationLoop';
import { SlimeCharacter } from '@/slime/character';
import { createSlimePainter } from '@/slime/painter';
import { BuddyActor } from './BuddyActor';
import { BuddyDirector } from './BuddyDirector';
import { bindPointer } from './pointer';
import { SpeechBalloon, type BalloonElements } from './SpeechBalloon';

export interface BuddyElements {
  readonly container: HTMLElement;
  readonly figure: SVGSVGElement;
  readonly balloon: BalloonElements;
}

export interface BuddyInputs {
  readonly settings: Settings;
  readonly session: SessionState;
  readonly guard: GuardState;
  readonly stage: Stage;
}

export interface RunningBuddy {
  update(inputs: BuddyInputs): void;
  stop(): void;
}

export function startBuddy(
  { container, figure, balloon: balloonElements }: BuddyElements,
  api: BuddyApi,
  initial: BuddyInputs,
): RunningBuddy {
  let current = initial;
  const character = new SlimeCharacter('idle', initial.settings.emblem !== null);
  const painter = createSlimePainter(figure, character);
  const actor = new BuddyActor(character, initial.stage);
  const balloon = new SpeechBalloon(balloonElements);
  const director = new BuddyDirector(
    actor,
    balloon,
    {
      moveToDisplay: (displayId) => api.stage.moveTo(displayId),
      confirmWarning: (id) => api.guard.confirmWarning(id),
    },
    { status: 'idle' },
    initial.stage,
    initial.settings.language,
  );

  const render = (alpha: number): void => {
    const { x, y } = actor.position;
    container.style.transform = `translate3d(${x.toFixed(2)}px, ${(y - actor.lift).toFixed(2)}px, 0)`;
    container.style.opacity = actor.opacity.toFixed(3);
    painter.paint(alpha, actor.lift);
    balloon.render();
    pointer.refresh();
  };

  const loop = startAnimationLoop({
    get pace() {
      return director.isPlaying || balloon.isActive ? 'active' : actor.pace;
    },
    step: (dt) => {
      director.step(dt);
      character.talking = balloon.isTalking;
      actor.step(dt);
      balloon.step(dt, actor.subject, director.stage);
    },
    render,
    stir: () => character.stir(),
  });
  const pointer = bindPointer(actor, {
    setInteractive: (interactive) => api.stage.setInteractive(interactive),
    openMenu: api.openMenu,
    wake: () => loop.wake(),
  });

  const update = (next: BuddyInputs): void => {
    const previous = current;
    current = next;
    director.language = next.settings.language;
    character.hasEmblem = next.settings.emblem !== null;
    if (next.stage !== previous.stage) director.setStage(next.stage);
    director.setSession(next.session);
    director.setGuard(next.guard);
    character.wake();
    loop.wake();
  };

  director.setSession(initial.session);
  director.setGuard(initial.guard);
  render(1);
  return {
    update,
    stop: () => {
      loop.stop();
      pointer.stop();
    },
  };
}
