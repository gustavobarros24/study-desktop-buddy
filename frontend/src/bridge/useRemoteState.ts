import type { Unsubscribe } from '@shared/api';
import { useEffect, useState } from 'react';

interface Reader<T> {
  get(): Promise<T>;
  onChange(listener: (value: T) => void): Unsubscribe;
}

export function useRemoteState<T>(reader: Reader<T>): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    let settled = false;
    const receive = (next: T): void => {
      settled = true;
      setValue(next);
    };
    const unsubscribe = reader.onChange(receive);
    reader
      .get()
      .then((initial) => {
        if (!settled) receive(initial);
      })
      .catch((error: unknown) => console.error('Remote state could not be read', error));
    return () => {
      settled = true;
      unsubscribe();
    };
  }, [reader]);
  return value;
}
