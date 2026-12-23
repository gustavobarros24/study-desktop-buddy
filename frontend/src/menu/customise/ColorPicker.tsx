import { DEFAULT_PREFERENCES } from '@shared/settings';
import { Pipette } from 'lucide-react';
import { RadioGroup } from 'radix-ui';
import type { CSSProperties, ReactElement } from 'react';
import type { Messages } from '../i18n/messages';
import { useMessages } from '../i18n/useMessages';
import { useSettings, useSettingsClient } from '../settings/SettingsContext';
import { cn } from '../ui/cn';

const SWATCHES: readonly { hex: string; name: keyof Messages['colors'] }[] = [
  { hex: DEFAULT_PREFERENCES.slimeColor, name: 'twilight' },
  { hex: '#b58cf2', name: 'lavender' },
  { hex: '#79c3f2', name: 'ice' },
  { hex: '#3fc2ab', name: 'aurora' },
  { hex: '#ec709f', name: 'rose' },
  { hex: '#f0a94e', name: 'amber' },
  { hex: '#aeb7c9', name: 'silver' },
];

const DISC =
  'grid size-7 place-items-center rounded-full outline-offset-4 transition-transform duration-200 ease-out';

export function ColorPicker(): ReactElement {
  const messages = useMessages();
  const { slimeColor } = useSettings();
  const client = useSettingsClient();
  const choose = (hex: string): void => client.update({ slimeColor: hex });
  const preset = SWATCHES.some(({ hex }) => hex === slimeColor);
  return (
    <div className="flex justify-center gap-2 px-5 pt-1.5 pb-3.5">
      <RadioGroup.Root
        aria-label={messages.slimeColor}
        value={preset ? slimeColor : ''}
        onValueChange={choose}
        orientation="horizontal"
        className="flex gap-2"
      >
        {SWATCHES.map(({ hex, name }) => (
          <RadioGroup.Item
            key={hex}
            value={hex}
            aria-label={messages.colors[name]}
            title={messages.colors[name]}
            style={{ '--swatch': hex } as CSSProperties}
            className="group size-7 cursor-pointer rounded-full outline-none"
          >
            <span
              className={cn(
                DISC,
                'bg-[radial-gradient(circle_at_50%_62%,color-mix(in_srgb,var(--swatch)_55%,#fff),var(--swatch)_68%)] shadow-[inset_0_0_0_1px_rgb(10_12_30/.3)]',
                'group-data-[state=checked]:scale-72 group-data-[state=checked]:outline-[2.5px] group-data-[state=checked]:outline-ink',
                'group-focus-visible:outline-[3px] group-focus-visible:outline-accent-strong',
              )}
            />
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <label className="relative size-7" title={messages.customColor}>
        <input
          type="color"
          value={slimeColor}
          aria-label={messages.customColor}
          onChange={(event) => choose(event.target.value)}
          className="peer absolute inset-0 size-full cursor-pointer opacity-0"
        />
        <span
          className={cn(
            DISC,
            'pointer-events-none bg-surface text-ink shadow-[inset_0_0_0_1px_var(--line)]',
            !preset && 'scale-72 bg-slime text-on-slime outline-[2.5px] outline-ink',
            'peer-focus-visible:outline-[3px] peer-focus-visible:outline-accent-strong',
          )}
        >
          <Pipette aria-hidden="true" className="size-[15px] stroke-[1.7px]" />
        </span>
      </label>
    </div>
  );
}
