import type { DistractionKind, Intervention } from '@shared/buddy';
import type { SessionState } from '@shared/session';
import type { Language } from '@shared/settings';

export interface Message {
  readonly tone: 'normal' | 'stern';
  readonly shout?: string;
  readonly text: string;
}

type Moment = 'start' | 'break' | 'back' | 'paused' | 'finished';

interface Lines {
  readonly moments: Readonly<Record<Moment, readonly [string, ...string[]]>>;
  readonly refusal: (service: string) => string;
  readonly forbidden: Readonly<Record<DistractionKind, string>>;
  readonly closeItYourself: string;
}

const LINES: Readonly<Record<Language, Lines>> = {
  'pt-PT': {
    moments: {
      start: ['Vamos a isto. Uma página de cada vez.'],
      break: [
        'Pausa. Descansa os olhos um bocadinho.',
        'Fecha os olhos comigo. Só um instante.',
        'Levanta-te e bebe um copo de água.',
      ],
      back: ['De volta ao estudo. Respira e continua.', 'Mais uma ronda. Eu guardo o silêncio.'],
      paused: ['Sessão em pausa. Retoma quando quiseres.'],
      finished: ['Muito bem. Sessão concluída.'],
    },
    refusal: (service) => `${service}? Não.`,
    forbidden: {
      tab: 'Este tipo de separador não é permitido durante o estudo.',
      app: 'Este tipo de aplicação não é permitido durante o estudo.',
    },
    closeItYourself: 'Não o consigo fechar daqui. Fecha-o tu, por favor.',
  },
  'en-US': {
    moments: {
      start: ["Let's do this. One page at a time."],
      break: [
        'Break time. Rest your eyes for a bit.',
        'Close your eyes with me. Just for a moment.',
        'Stand up and get a glass of water.',
      ],
      back: ['Back to studying. Breathe and carry on.', "One more round. I'll keep it quiet."],
      paused: ['Session paused. Resume whenever you like.'],
      finished: ['Well done. Session complete.'],
    },
    refusal: (service) => `${service}? Nope.`,
    forbidden: {
      tab: "This kind of tab isn't allowed while you study.",
      app: "This kind of app isn't allowed while you study.",
    },
    closeItYourself: "I can't close it from here. Please close it yourself.",
  },
};

function momentBetween(previous: SessionState, next: SessionState): Moment | null {
  if (next.status === 'finished') return previous.status === 'finished' ? null : 'finished';
  if (next.status === 'paused') return previous.status === 'running' ? 'paused' : null;
  if (next.status !== 'running') return null;
  if (previous.status === 'idle' || previous.status === 'finished') return 'start';
  if (previous.phase === next.phase && previous.round === next.round) return null;
  return next.phase === 'break' ? 'break' : 'back';
}

export function describeTransition(
  previous: SessionState,
  next: SessionState,
  language: Language,
): Message | null {
  const moment = momentBetween(previous, next);
  if (!moment) return null;
  const options = LINES[language].moments[moment];
  const round = next.status === 'running' ? next.round - 1 : 0;
  return { tone: 'normal', text: options[round % options.length] ?? options[0] };
}

export function describeDistraction(
  { service, kind, closable }: Intervention,
  language: Language,
): Message {
  const { refusal, forbidden, closeItYourself } = LINES[language];
  return {
    tone: 'stern',
    shout: refusal(service),
    text: closable ? forbidden[kind] : `${forbidden[kind]} ${closeItYourself}`,
  };
}
