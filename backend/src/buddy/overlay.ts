import type { Unsubscribe } from '@shared/api';
import type { Stage, StageRect } from '@shared/buddy';
import { BrowserWindow, screen, type Display, type Rectangle } from 'electron';
import { createEmitter } from '../emitter';
import { rendererPreferences } from '../windows/renderer';

export interface Overlay {
  readonly window: BrowserWindow;
  getStage(): Stage;
  onStageChange(listener: (stage: Stage) => void): Unsubscribe;
  moveTo(displayId: number): Stage;
  setInteractive(interactive: boolean): void;
}

const findDisplay = (id: number): Display =>
  screen.getAllDisplays().find((display) => display.id === id) ?? screen.getPrimaryDisplay();

export function locateOnStage(physical: Rectangle): StageRect {
  const { x, y, width, height } = screen.screenToDipRect(null, physical);
  const { id, workArea } = screen.getDisplayMatching({ x, y, width, height });
  return { displayId: id, x: x - workArea.x, y: y - workArea.y, width, height };
}

export function createOverlay(): Overlay {
  const changes = createEmitter<Stage>();
  let display = screen.getPrimaryDisplay();
  let interactive = false;

  const window = new BrowserWindow({
    ...display.workArea,
    show: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    roundedCorners: false,
    resizable: false,
    skipTaskbar: true,
    focusable: false,
    webPreferences: rendererPreferences('buddy'),
  });

  const letClicksThrough = (enabled: boolean): void =>
    window.setIgnoreMouseEvents(enabled, { forward: true });

  const release = (): void => {
    interactive = false;
    letClicksThrough(true);
  };

  const getStage = (): Stage => ({
    displayId: display.id,
    width: display.workArea.width,
    height: display.workArea.height,
  });

  const covers = ({ x, y, width, height }: Rectangle): boolean => {
    const bounds = window.getBounds();
    return bounds.x === x && bounds.y === y && bounds.width === width && bounds.height === height;
  };

  const cover = (next: Display): Stage => {
    display = next;
    if (!covers(display.workArea)) window.setBounds(display.workArea);
    if (!covers(display.workArea)) window.setBounds(display.workArea);
    return getStage();
  };

  const refit = (): void => {
    changes.emit(cover(findDisplay(display.id)));
  };

  window.setAlwaysOnTop(true, 'screen-saver');
  letClicksThrough(true);
  window.on('unresponsive', () => letClicksThrough(true));
  window.on('responsive', () => letClicksThrough(!interactive));
  window.webContents.on('render-process-gone', (_event, { reason }) => {
    release();
    if (reason === 'clean-exit') return;
    console.error(`The buddy renderer stopped: ${reason}`);
    window.webContents.reload();
  });
  const stopWatchingDisplays = watchDisplays(refit);
  window.once('closed', stopWatchingDisplays);

  return {
    window,
    getStage,
    onStageChange: changes.subscribe,
    moveTo: (displayId) => {
      release();
      return cover(findDisplay(displayId));
    },
    setInteractive: (next) => {
      interactive = next;
      letClicksThrough(!interactive);
    },
  };
}

function watchDisplays(listener: () => void): Unsubscribe {
  screen.on('display-added', listener);
  screen.on('display-removed', listener);
  screen.on('display-metrics-changed', listener);
  return () => {
    screen.off('display-added', listener);
    screen.off('display-removed', listener);
    screen.off('display-metrics-changed', listener);
  };
}
