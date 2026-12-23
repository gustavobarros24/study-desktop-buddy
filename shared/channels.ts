export const SETTINGS_CHANNELS = {
  get: 'settings:get',
  changed: 'settings:changed',
  update: 'settings:update',
  importEmblem: 'settings:import-emblem',
  placeEmblem: 'settings:place-emblem',
  removeEmblem: 'settings:remove-emblem',
} as const;

export const SESSION_CHANNELS = {
  get: 'session:get',
  changed: 'session:changed',
  start: 'session:start',
  pause: 'session:pause',
  resume: 'session:resume',
  stop: 'session:stop',
} as const;

export const MENU_CHANNELS = {
  open: 'menu:open',
  ready: 'menu:ready',
  close: 'menu:close',
} as const;
