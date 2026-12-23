import type { Messages } from './messages';

export const enUS: Messages = {
  windowTitle: 'Study Desktop Buddy: settings',
  close: 'Close',
  language: 'Language',
  appearance: 'Appearance',
  lightMode: 'Light mode',
  darkMode: 'Dark mode',

  slimeColor: 'Slime color',
  customColor: 'Custom color',
  colors: {
    twilight: 'Twilight',
    lavender: 'Lavender',
    ice: 'Ice',
    aurora: 'Aurora',
    rose: 'Rose',
    amber: 'Amber',
    silver: 'Silver',
  },

  chooseImage: 'Choose image',
  dropHint: 'or drop a PNG or a logo here',
  dropNow: 'Drop to put it on Buddy',
  replaceImage: 'Replace image',
  removeImage: 'Remove image',
  imagePosition: 'Image position on Buddy. Drag it or use the arrow keys.',
  imageAdjustments: 'Image adjustments',
  size: 'Size',
  rotation: 'Rotation',
  opacity: 'Opacity',
  sizeField: 'Image size, percent',
  rotationField: 'Image rotation, degrees',
  opacityField: 'Image opacity, percent',
  imageAdded: (name) => `Image ${name} applied to Buddy`,
  imageRemoved: 'Image removed',
  imageErrors: {
    type: (name) => `“${name}” is not a supported image. Choose a PNG, JPG, WebP, GIF or SVG file.`,
    size: (name, megabytes) => `“${name}” is larger than ${megabytes} MB. Choose a smaller file.`,
    dimensions: (name) => `The dimensions of “${name}” are too large. Choose a smaller image.`,
    read: (name) => `“${name}” could not be opened. The file may be damaged.`,
    save: (name) => `“${name}” could not be saved. Check your disk space and try again.`,
    remove: (name) => `“${name}” could not be removed. Try again.`,
  },

  range: (min, max) => `Use a value from ${min} to ${max}.`,
  scrubHint: 'Drag a number sideways, or click to type.',
  studyField: 'Study time, in minutes',
  breakField: 'Break between rounds, in minutes',
  roundsField: 'Number of rounds',
  sentenceStudy: 'Study for',
  sentenceStudyUnit: 'min,',
  sentenceBreak: 'with',
  sentenceBreakUnit: 'min breaks,',
  sentenceRounds: 'for',
  sentenceRoundsUnit: (rounds) => (rounds === 1 ? 'round.' : 'rounds.'),

  endsAt: (time, _hour, tomorrow) => `Ends ${tomorrow ? 'tomorrow ' : ''}at ${time}`,
  sequence: (rounds, study, rest) =>
    rounds === 1
      ? `Session sequence: 1 round of ${study} min, no breaks`
      : `Session sequence: ${rounds} rounds of ${study} min, with ${rest} min breaks`,
  breakdown: (study, rest) =>
    rest ? `${study} of study and ${rest} of breaks` : `${study} of study, no breaks`,

  start: 'Start studying',
  pause: 'Pause',
  resume: 'Resume',
  stop: 'Stop',
  again: 'Set up another session',
  phase: (phase, round, rounds) =>
    phase === 'study'
      ? `Study, round ${round} of ${rounds}`
      : `Break after round ${round} of ${rounds}`,
  paused: 'Paused',
  nextStudy: (minutes) => `Up next: ${minutes} min of study`,
  nextBreak: (minutes) => `Up next: ${minutes} min break`,
  lastRound: 'This is the last round',
  timeLeft: 'Time left in this stage',
  sessionLeft: (duration) => `Left: ${duration}`,
  finished: 'Session complete',
  finishedDetail: (duration) => `You studied for ${duration}.`,
  commandFailed: 'The session could not be updated. Try again.',
};
