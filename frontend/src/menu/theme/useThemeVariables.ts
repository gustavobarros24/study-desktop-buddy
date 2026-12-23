import type { Theme } from '@shared/settings';
import { useLayoutEffect } from 'react';
import { createPalette } from './palette';

export function useThemeVariables(theme: Theme, slimeColor: string): void {
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    style.colorScheme = theme;
    for (const [name, value] of Object.entries(createPalette(theme, slimeColor))) {
      style.setProperty(`--${name}`, value);
    }
  }, [theme, slimeColor]);
}
