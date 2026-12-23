import type { Unsubscribe } from '@shared/api';
import type { GuardState, InterventionOutcome, StageRect } from '@shared/buddy';
import { createEmitter } from '../../emitter';
import type { SessionService } from '../../session/service';
import { startGuardHelper, type GuardHelper } from './helper';
import type { Sighting } from './messages';

const CLOSE_TIMEOUT_MS = 4000;
const RETRY_AFTER_MS = 25_000;
const RESTART_DELAY_MS = 5000;
const MAX_RESTARTS = 3;

export interface GuardService {
  get(): GuardState;
  onChange(listener: (state: GuardState) => void): Unsubscribe;
  confirmWarning(id: number): void;
}

export type LocateTarget = (target: Sighting['target']) => StageRect;

const QUIET: GuardState = { intervention: null, outcome: null };

export function startGuardService(session: SessionService, locate: LocateTarget): GuardService {
  const changes = createEmitter<GuardState>();
  const sightings = new Map<number, Sighting>();
  const spared = new Map<number, NodeJS.Timeout>();
  let state = QUIET;
  let helper: GuardHelper | undefined;
  let closing: NodeJS.Timeout | undefined;
  let restart: NodeJS.Timeout | undefined;
  let restarts = 0;
  let watching = false;

  const publish = (next: GuardState): void => {
    state = next;
    changes.emit(state);
  };

  const present = ({ id, service, kind, closable, target }: Sighting) => ({
    id,
    service,
    kind,
    closable,
    target: locate(target),
  });

  const advance = (outcome: InterventionOutcome | null): void => {
    clearTimeout(closing);
    closing = undefined;
    const next = [...sightings.values()].find(({ id }) => !spared.has(id));
    if (!next && !state.intervention) return;
    publish({ intervention: next ? present(next) : null, outcome });
  };

  const spare = (id: number): void => {
    const retry = setTimeout(() => {
      spared.delete(id);
      if (!state.intervention) advance(null);
    }, RETRY_AFTER_MS);
    spared.set(id, retry);
    advance('kept');
  };

  const forgetSightings = (): void => {
    for (const retry of spared.values()) clearTimeout(retry);
    spared.clear();
    sightings.clear();
    advance('cancelled');
  };

  const onSighting = (sighting: Sighting): void => {
    sightings.set(sighting.id, sighting);
    if (!state.intervention) advance(null);
    else if (state.intervention.id === sighting.id) {
      publish({ ...state, intervention: present(sighting) });
    }
  };

  const onGone = (id: number, closed: boolean): void => {
    sightings.delete(id);
    clearTimeout(spared.get(id));
    spared.delete(id);
    if (state.intervention?.id === id) advance(closed ? 'closed' : 'cancelled');
  };

  const onLost = (reason: string): void => {
    console.error(`The study guard helper stopped: ${reason}`);
    helper = undefined;
    forgetSightings();
    if (restarts >= MAX_RESTARTS) return;
    restarts += 1;
    restart = setTimeout(launch, RESTART_DELAY_MS);
  };

  const launch = (): void => {
    helper = startGuardHelper({ onSighting, onGone, onLost });
  };

  const setWatching = (next: boolean): void => {
    if (watching === next) return;
    watching = next;
    clearTimeout(restart);
    restarts = 0;
    if (watching) {
      launch();
      return;
    }
    helper?.stop();
    helper = undefined;
    forgetSightings();
  };

  session.onChange((next) => setWatching(next.status === 'running' && next.phase === 'study'));

  return {
    get: () => state,
    onChange: changes.subscribe,
    confirmWarning: (id) => {
      const { intervention } = state;
      if (intervention?.id !== id || closing) return;
      if (!intervention.closable) {
        spare(id);
        return;
      }
      closing = setTimeout(() => spare(id), CLOSE_TIMEOUT_MS);
      helper?.close(id);
    },
  };
}
