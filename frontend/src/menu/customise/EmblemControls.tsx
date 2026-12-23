import { EMBLEM_LIMITS, type Emblem, type EmblemPlacement } from '@shared/settings';
import { ArrowLeftRight, Trash2 } from 'lucide-react';
import type { ReactElement } from 'react';
import { useMessages } from '../i18n/useMessages';
import { Button } from '../ui/Button';
import { NumberInput } from '../ui/NumberInput';

export type AdjustmentField = 'size' | 'rotation' | 'opacity';

const ADJUSTMENTS: readonly { field: AdjustmentField; unit: string; pixelsPerUnit: number }[] = [
  { field: 'size', unit: '%', pixelsPerUnit: 2 },
  { field: 'rotation', unit: '°', pixelsPerUnit: 1.5 },
  { field: 'opacity', unit: '%', pixelsPerUnit: 2 },
];

const STEP = 5;

interface EmblemControlsProps {
  readonly emblem: Emblem;
  readonly errorId: string;
  readonly onPlace: (placement: EmblemPlacement) => void;
  readonly onValidity: (field: AdjustmentField, valid: boolean) => void;
  readonly onReplace: () => void;
  readonly onRemove: () => void;
}

export function EmblemControls({
  emblem,
  errorId,
  onPlace,
  onValidity,
  onReplace,
  onRemove,
}: EmblemControlsProps): ReactElement {
  const messages = useMessages();
  const { name, url, placement } = emblem;
  const labels: Record<AdjustmentField, string> = {
    size: messages.sizeField,
    rotation: messages.rotationField,
    opacity: messages.opacityField,
  };
  return (
    <div role="group" aria-label={messages.imageAdjustments}>
      <div className="mb-2 grid grid-cols-[34px_1fr_auto_auto] items-center gap-1">
        <img src={url} alt="" className="size-[34px] object-contain" />
        <b className="truncate pl-1.5 font-semibold" title={name}>
          {name}
        </b>
        <Button
          variant="ghost"
          size="icon"
          aria-label={messages.replaceImage}
          title={messages.replaceImage}
          onClick={onReplace}
        >
          <ArrowLeftRight aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={messages.removeImage}
          title={messages.removeImage}
          onClick={onRemove}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-3.5">
        {ADJUSTMENTS.map(({ field, unit, pixelsPerUnit }) => (
          <label key={field} className="text-[12.5px] text-muted">
            {messages[field]}
            <span className="flex items-baseline border-b-[1.5px] border-line font-numerals text-[19px] text-ink focus-within:border-accent-strong focus-within:shadow-[0_1.5px_0_var(--accent-strong)] hover:border-accent-strong has-aria-invalid:border-danger">
              <NumberInput
                value={placement[field]}
                range={{ ...EMBLEM_LIMITS[field], step: STEP }}
                pixelsPerUnit={pixelsPerUnit}
                label={labels[field]}
                describedBy={errorId}
                className="max-w-[3em] min-w-[1ch]"
                onChange={(value) => onPlace({ ...placement, [field]: value })}
                onValidity={(valid) => onValidity(field, valid)}
              />
              <span aria-hidden="true">{unit}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
