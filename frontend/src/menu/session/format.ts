import type { Language } from '@shared/settings';

const MINUTE_MS = 60_000;

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export const formatRemaining = (milliseconds: number): string =>
  formatDuration(Math.ceil(milliseconds / MINUTE_MS));

export function formatCountdown(milliseconds: number): string {
  const seconds = Math.ceil(milliseconds / 1000);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

export const formatClock = (time: number, language: Language): string =>
  new Intl.DateTimeFormat(language, {
    hour: language === 'pt-PT' ? '2-digit' : 'numeric',
    minute: '2-digit',
  }).format(time);
