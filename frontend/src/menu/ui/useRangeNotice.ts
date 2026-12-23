import { useState } from 'react';

interface RangeNotice<Field extends string> {
  readonly field: Field | null;
  readonly report: (field: Field, valid: boolean) => void;
}

export function useRangeNotice<Field extends string>(): RangeNotice<Field> {
  const [field, setField] = useState<Field | null>(null);
  const report = (reported: Field, valid: boolean): void =>
    setField((current) => {
      if (!valid) return reported;
      return current === reported ? null : current;
    });
  return { field, report };
}
