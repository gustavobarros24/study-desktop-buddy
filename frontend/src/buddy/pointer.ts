import type { Point } from '@/slime/math';
import type { BuddyActor } from './BuddyActor';

const CURIOSITY_REACH = 320;
const CURIOSITY_MS = 5000;

export interface PointerPorts {
  readonly setInteractive: (interactive: boolean) => void;
  readonly openMenu: () => void;
  readonly wake: () => void;
}

export interface PointerControl {
  refresh(): void;
  stop(): void;
}

export function bindPointer(actor: BuddyActor, ports: PointerPorts): PointerControl {
  const { character } = actor;
  const listeners = new AbortController();
  const { signal } = listeners;
  let cursor: Point | null = null;
  let movedAt = 0;
  let isInteractive = false;

  const refresh = (): void => {
    const isHovering = cursor !== null && actor.contains(cursor);
    const next = actor.isHeld || isHovering;
    document.body.dataset['grip'] = actor.isHeld ? 'held' : isHovering ? 'hover' : '';
    if (next !== isInteractive) {
      isInteractive = next;
      ports.setInteractive(next);
    }
    const local = cursor && actor.toLocal(cursor);
    const isCurious =
      local !== null &&
      performance.now() - movedAt < CURIOSITY_MS &&
      Math.hypot(local.x, local.y) < CURIOSITY_REACH;
    character.curiosity = isCurious ? local : null;
  };

  const track = (event: PointerEvent): void => {
    cursor = { x: event.clientX, y: event.clientY };
    movedAt = performance.now();
    if (actor.isHeld && event.buttons === 0) actor.release();
    actor.dragTo(cursor);
    refresh();
    if (!character.curiosity && !actor.isHeld) return;
    character.wake();
    ports.wake();
  };

  const release = (): void => {
    actor.release();
    refresh();
    ports.wake();
  };

  const press = (event: PointerEvent): void => {
    track(event);
    if (event.button !== 0 || !cursor || !actor.contains(cursor)) return;
    event.preventDefault();
    document.documentElement.setPointerCapture(event.pointerId);
    actor.grab(cursor);
    refresh();
    ports.wake();
  };

  const leave = (): void => {
    if (actor.isHeld) return;
    cursor = null;
    refresh();
  };

  const openMenu = (event: MouseEvent): void => {
    event.preventDefault();
    if (actor.contains({ x: event.clientX, y: event.clientY })) ports.openMenu();
  };

  addEventListener('pointermove', track, { signal });
  addEventListener('pointerdown', press, { signal });
  addEventListener('pointerup', release, { signal });
  addEventListener('pointercancel', release, { signal });
  document.documentElement.addEventListener('lostpointercapture', release, { signal });
  document.documentElement.addEventListener('pointerleave', leave, { signal });
  addEventListener('contextmenu', openMenu, { signal });
  addEventListener('dblclick', openMenu, { signal });

  return {
    refresh,
    stop: () => {
      listeners.abort();
      ports.setInteractive(false);
    },
  };
}
