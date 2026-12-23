import { Slime, type SlimeMood } from '@/slime/Slime';
import { EMBLEM_LIMITS } from '@shared/settings';
import { Image } from 'lucide-react';
import { useId, useRef, useState, type ChangeEvent, type ReactElement } from 'react';
import { useMessages } from '../i18n/useMessages';
import { useSettings, useSettingsClient } from '../settings/SettingsContext';
import { Button } from '../ui/Button';
import { cn } from '../ui/cn';
import { useRangeNotice } from '../ui/useRangeNotice';
import { ColorPicker } from './ColorPicker';
import { EmblemControls, type AdjustmentField } from './EmblemControls';
import { EmblemFrame } from './EmblemFrame';
import { ACCEPTED_TYPES } from './prepareEmblem';
import { useEmblemImport } from './useEmblemImport';
import { useFileDrop } from './useFileDrop';

interface CustomiseStageProps {
  readonly mood: SlimeMood;
}

export function CustomiseStage({ mood }: CustomiseStageProps): ReactElement {
  const messages = useMessages();
  const { emblem, slimeColor } = useSettings();
  const { placeEmblem } = useSettingsClient();
  const { error, notice, importFile, remove, dismiss } = useEmblemImport();
  const outOfRange = useRangeNotice<AdjustmentField>();
  const [importRequested, setImportRequested] = useState(false);
  const [removalRequested, setRemovalRequested] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const errorId = useId();

  const accept = (file: File): void => {
    setImportRequested(true);
    void importFile(file);
  };
  const dropping = useFileDrop(accept);

  const pick = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) accept(file);
  };

  const openPicker = (): void => picker.current?.click();

  const discard = (): void => {
    setRemovalRequested(true);
    void remove();
  };

  const reportRange = (field: AdjustmentField, valid: boolean): void => {
    dismiss();
    outOfRange.report(field, valid);
  };

  const limits = emblem && outOfRange.field ? EMBLEM_LIMITS[outOfRange.field] : null;

  return (
    <>
      <div className="group/preview relative min-h-0 flex-1">
        <div className="absolute inset-0">
          <Slime
            color={slimeColor}
            mood={mood}
            emblem={emblem}
            className="size-full overflow-visible"
          />
          {emblem && (
            <EmblemFrame
              key={emblem.url}
              emblem={emblem}
              label={messages.imagePosition}
              focusOnMount={importRequested}
              onPlace={placeEmblem}
            />
          )}
        </div>
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-4 top-0 bottom-1.5 grid place-items-end justify-center rounded-[14px] pb-3 font-semibold opacity-0 outline-[1.5px] -outline-offset-1 outline-accent-strong transition-opacity duration-150 outline-dashed',
            dropping && 'opacity-100',
          )}
        >
          <span className="rounded-lg bg-ink px-3.5 py-1.5 text-surface">{messages.dropNow}</span>
        </div>
      </div>
      <ColorPicker />
      <div className="min-h-[124px] border-t border-line px-5 pt-3.5 pb-[18px]">
        {emblem ? (
          <EmblemControls
            key={emblem.url}
            emblem={emblem}
            errorId={errorId}
            onPlace={placeEmblem}
            onValidity={reportRange}
            onReplace={openPicker}
            onRemove={discard}
          />
        ) : (
          <div className="flex min-h-10 items-center gap-3">
            <Button variant="quiet" size="medium" autoFocus={removalRequested} onClick={openPicker}>
              <Image aria-hidden="true" />
              {messages.chooseImage}
            </Button>
            <p className="text-[13px] text-muted">{messages.dropHint}</p>
          </div>
        )}
        <p
          id={errorId}
          role="alert"
          className="mt-2 text-[13px] font-semibold wrap-anywhere text-danger select-text empty:hidden"
        >
          {error || (limits ? messages.range(limits.min, limits.max) : '')}
        </p>
      </div>
      <input ref={picker} type="file" accept={ACCEPTED_TYPES} hidden onChange={pick} />
      <p className="sr-only" aria-live="polite">
        {notice}
      </p>
    </>
  );
}
