import type { GuardState, Stage, StageRect } from '@shared/buddy';
import type { SessionState } from '@shared/session';
import type { Language } from '@shared/settings';
import type { SlimeMood } from '@/slime/expressions';
import { clamp, type Point } from '@/slime/math';
import type { BuddyActor } from './BuddyActor';
import { describeDistraction, describeTransition, type Message } from './lines';
import {
  fadeIn,
  fadeOut,
  leanIntoButton,
  reach,
  runWhile,
  travelTo,
  wait,
  waitWhile,
  type Scene,
} from './scenes';
import type { SpeechBalloon } from './SpeechBalloon';

const PERCH_REACH = 0.72;
const PERCH_RISE = 10;
const ENTRY_OFFSET = 240;
const CLOSE_PATIENCE_SECONDS = 6;

export interface DirectorPorts {
  readonly moveToDisplay: (displayId: number) => Promise<Stage>;
  readonly confirmWarning: (id: number) => void;
}

interface Home {
  readonly displayId: number;
  readonly position: Point;
}

const centerOf = ({ x, y, width, height }: StageRect): Point => ({
  x: x + width / 2,
  y: y + height / 2,
});

function moodFor(session: SessionState): SlimeMood {
  if (session.status === 'finished') return 'happy';
  if (session.status !== 'running') return 'idle';
  return session.phase === 'study' ? 'focused' : 'sleepy';
}

export class BuddyDirector {
  language: Language;
  stage: Stage;

  private scene: Scene | null = null;
  private guard: GuardState = { intervention: null, outcome: null };
  private pendingMessage: Message | null = null;

  constructor(
    private readonly actor: BuddyActor,
    private readonly balloon: SpeechBalloon,
    private readonly ports: DirectorPorts,
    private session: SessionState,
    stage: Stage,
    language: Language,
  ) {
    this.stage = stage;
    this.language = language;
  }

  get isPlaying(): boolean {
    return this.scene !== null;
  }

  setSession(next: SessionState): void {
    const message = describeTransition(this.session, next, this.language);
    this.session = next;
    if (this.scene) {
      this.pendingMessage = message ?? this.pendingMessage;
      return;
    }
    this.actor.character.setMood(moodFor(next));
    if (message) this.balloon.say(message);
  }

  setGuard(next: GuardState): void {
    this.guard = next;
    if (next.intervention && !this.scene) this.scene = this.intervene();
  }

  setStage(stage: Stage): void {
    this.stage = stage;
    this.actor.setStage(stage);
  }

  step(dt: number): void {
    if (!this.scene || this.actor.isRecovering) return;
    if (this.scene.next(dt).done) this.scene = null;
  }

  private *intervene(): Scene {
    const { actor, balloon } = this;
    const { character } = actor;
    const home: Home = { displayId: this.stage.displayId, position: { ...actor.position } };
    actor.forgetGrab();
    balloon.dismiss();
    while (this.guard.intervention) {
      const { id } = this.guard.intervention;
      yield* runWhile(() => this.guard.intervention?.id === id, this.confront(id));
      yield* this.recover();
    }
    if (this.guard.outcome === 'closed') {
      character.setMood('happy');
      yield* wait(0.7);
    }
    if (!actor.wasGrabbed) yield* this.returnTo(home);
    character.lookAt = null;
    actor.forgetGrab();
    if (this.guard.intervention) {
      yield* this.intervene();
      return;
    }
    character.setMood(moodFor(this.session));
    if (this.pendingMessage) balloon.say(this.pendingMessage);
    this.pendingMessage = null;
  }

  private *confront(id: number): Scene {
    const { actor, balloon } = this;
    const { character } = actor;
    let target = this.guard.intervention?.target;
    const follow = (): StageRect => {
      const { intervention } = this.guard;
      if (intervention?.id === id) target = intervention.target;
      return target ?? { displayId: this.stage.displayId, x: 0, y: 0, width: 0, height: 0 };
    };
    const watchTarget = (): void => {
      character.lookAt = actor.toLocal(centerOf(follow()));
    };

    watchTarget();
    yield* wait(0.25);
    character.setMood('stern');
    yield* wait(0.45);
    if (follow().displayId !== this.stage.displayId) yield* this.enterDisplay(follow());
    yield* reach(actor, () => this.perchFor(follow()));
    watchTarget();
    yield* wait(0.45);
    const { intervention } = this.guard;
    if (!intervention) return;
    balloon.say(describeDistraction(intervention, this.language));
    character.lookAt = null;
    character.glanceAt({ x: 0, y: 0.05 }, 1.6);
    yield* wait(1.6);
    yield* waitWhile(() => {
      watchTarget();
      return balloon.isVisible;
    });
    yield* reach(actor, () => this.perchFor(follow()));
    watchTarget();
    actor.forgetGrab();
    if (intervention.closable) yield* leanIntoButton(actor, this.sideOf(follow()));
    this.ports.confirmWarning(id);
    yield* wait(0.3);
    actor.endStunt();
    yield* wait(CLOSE_PATIENCE_SECONDS);
  }

  private *recover(): Scene {
    const { actor, balloon } = this;
    actor.endStunt();
    actor.opacity = 1;
    balloon.dismiss();
    yield* waitWhile(() => !actor.isSettled);
    yield* wait(0.2);
  }

  private *returnTo(home: Home): Scene {
    const { actor } = this;
    if (home.displayId !== this.stage.displayId) {
      yield* fadeOut(actor);
      yield* this.moveToDisplay(home.displayId);
      actor.teleport(actor.clampToStage(home.position));
      yield* fadeIn(actor);
      return;
    }
    const target = actor.clampToStage(home.position);
    actor.character.lookAt = actor.toLocal({ x: target.x, y: target.y - 60 });
    if (Math.hypot(target.x - actor.position.x, target.y - actor.position.y) > 1) {
      yield* travelTo(actor, target);
    }
    actor.endStunt();
  }

  private *enterDisplay(target: StageRect): Scene {
    const { actor } = this;
    yield* fadeOut(actor);
    yield* this.moveToDisplay(target.displayId);
    const perch = this.perchFor(target);
    actor.teleport(actor.clampToStage({ x: perch.x - ENTRY_OFFSET, y: perch.y + ENTRY_OFFSET }));
    yield* fadeIn(actor);
  }

  private *moveToDisplay(displayId: number): Scene {
    let isMoving = true;
    this.ports
      .moveToDisplay(displayId)
      .then((stage) => this.setStage(stage))
      .catch((error: unknown) => console.error('The buddy could not change display', error))
      .finally(() => {
        isMoving = false;
      });
    yield* waitWhile(() => isMoving);
  }

  private sideOf(target: StageRect): number {
    const needed = this.actor.character.body.halfWidth * (1 + PERCH_REACH);
    return centerOf(target).x < needed ? -1 : 1;
  }

  private perchFor(target: StageRect): Point {
    const { actor, stage } = this;
    const { x, y } = centerOf(target);
    const reachX = actor.character.body.halfWidth * PERCH_REACH * this.sideOf(target);
    return actor.clampToStage({
      x: clamp(x, 0, stage.width) - reachX,
      y: clamp(y, 0, stage.height) - PERCH_RISE,
    });
  }
}
