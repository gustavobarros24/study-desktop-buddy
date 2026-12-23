import type { Unsubscribe } from '@shared/api';

export interface Emitter<T> {
  readonly emit: (value: T) => void;
  readonly subscribe: (listener: (value: T) => void) => Unsubscribe;
}

export function createEmitter<T>(): Emitter<T> {
  const listeners = new Set<(value: T) => void>();
  return {
    emit: (value) => {
      for (const listener of [...listeners]) listener(value);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
