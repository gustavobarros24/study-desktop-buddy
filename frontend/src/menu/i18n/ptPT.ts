import type { SessionPhase } from '@shared/session';

export const ptPT = {
  windowTitle: 'Study Desktop Buddy: definições',
  close: 'Fechar',
  language: 'Idioma',
  appearance: 'Aspeto',
  lightMode: 'Modo claro',
  darkMode: 'Modo escuro',

  slimeColor: 'Cor do slime',
  customColor: 'Cor personalizada',
  colors: {
    twilight: 'Crepúsculo',
    lavender: 'Lavanda',
    ice: 'Gelo',
    aurora: 'Aurora',
    rose: 'Rosa',
    amber: 'Âmbar',
    silver: 'Prata',
  },

  chooseImage: 'Escolher imagem',
  dropHint: 'ou larga aqui um PNG, um logótipo…',
  dropNow: 'Larga para aplicar ao Buddy',
  replaceImage: 'Trocar imagem',
  removeImage: 'Remover imagem',
  imagePosition: 'Posição da imagem no Buddy. Arrasta ou usa as setas do teclado.',
  imageAdjustments: 'Ajustes da imagem',
  size: 'Tamanho',
  rotation: 'Rotação',
  opacity: 'Opacidade',
  sizeField: 'Tamanho da imagem, em percentagem',
  rotationField: 'Rotação da imagem, em graus',
  opacityField: 'Opacidade da imagem, em percentagem',
  imageAdded: (name: string) => `Imagem ${name} aplicada ao Buddy`,
  imageRemoved: 'Imagem removida',
  imageErrors: {
    type: (name: string) =>
      `“${name}” não é uma imagem compatível. Escolhe um ficheiro PNG, JPG, WebP, GIF ou SVG.`,
    size: (name: string, megabytes: number) =>
      `“${name}” tem mais de ${megabytes} MB. Escolhe um ficheiro mais pequeno.`,
    dimensions: (name: string) =>
      `“${name}” tem dimensões demasiado grandes. Escolhe uma imagem mais pequena.`,
    read: (name: string) => `Não foi possível abrir “${name}”. O ficheiro pode estar danificado.`,
    save: (name: string) =>
      `Não foi possível guardar “${name}”. Verifica o espaço em disco e tenta de novo.`,
    remove: (name: string) => `Não foi possível remover “${name}”. Tenta de novo.`,
  },

  range: (min: number, max: number) => `Usa um valor de ${min} a ${max}.`,
  scrubHint: 'Arrasta um número para os lados ou clica para escrever.',
  studyField: 'Tempo de estudo, em minutos',
  breakField: 'Intervalo entre rondas, em minutos',
  roundsField: 'Número de rondas',
  sentenceStudy: 'Estudar',
  sentenceStudyUnit: 'min,',
  sentenceBreak: 'com intervalos de',
  sentenceBreakUnit: 'min,',
  sentenceRounds: 'durante',
  sentenceRoundsUnit: (rounds: number): string => (rounds === 1 ? 'ronda.' : 'rondas.'),

  endsAt: (time: string, hour: number, tomorrow: boolean) =>
    `Termina ${tomorrow ? 'amanhã ' : ''}${hour === 1 ? 'à' : 'às'} ${time}`,
  sequence: (rounds: number, study: number, rest: number) =>
    rounds === 1
      ? `Sequência da sessão: 1 ronda de ${study} min, sem intervalos`
      : `Sequência da sessão: ${rounds} rondas de ${study} min, com intervalos de ${rest} min`,
  breakdown: (study: string, rest: string | null) =>
    rest ? `${study} de estudo e ${rest} de intervalo` : `${study} de estudo, sem intervalos`,

  start: 'Começar a estudar',
  pause: 'Pausar',
  resume: 'Retomar',
  stop: 'Parar',
  again: 'Preparar outra sessão',
  phase: (phase: SessionPhase, round: number, rounds: number) =>
    phase === 'study'
      ? `Estudo, ronda ${round} de ${rounds}`
      : `Intervalo após a ronda ${round} de ${rounds}`,
  paused: 'Em pausa',
  nextStudy: (minutes: number) => `A seguir: ${minutes} min de estudo`,
  nextBreak: (minutes: number) => `A seguir: intervalo de ${minutes} min`,
  lastRound: 'Esta é a última ronda',
  timeLeft: 'Tempo restante nesta etapa',
  sessionLeft: (duration: string) => `Restante: ${duration}`,
  finished: 'Sessão concluída',
  finishedDetail: (duration: string) => `Estudaste ${duration}.`,
  commandFailed: 'Não foi possível atualizar a sessão. Tenta de novo.',
};
