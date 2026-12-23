import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps, ReactElement } from 'react';
import { cn } from './cn';

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center font-semibold whitespace-nowrap [&_svg]:size-[18px] [&_svg]:shrink-0 [&_svg]:stroke-[1.7px]',
  {
    variants: {
      variant: {
        primary:
          'min-w-32 bg-accent text-on-accent shadow-[0_8px_22px_-10px_var(--slime)] transition-shadow duration-200 hover:shadow-[0_0_0_3px_var(--accent-soft),0_10px_26px_-8px_var(--slime)]',
        quiet:
          'bg-surface text-ink shadow-[inset_0_0_0_1px_var(--line)] transition-shadow duration-150 hover:shadow-[inset_0_0_0_1.5px_var(--accent-strong)]',
        ghost: 'text-muted transition-colors duration-150 hover:bg-ink/10 hover:text-ink',
      },
      size: {
        medium: 'h-[38px] gap-2 rounded-[9px] px-3.5',
        large: 'h-[46px] gap-2 rounded-[11px] px-[18px] text-[15px]',
        icon: 'size-[34px] rounded-lg',
      },
    },
  },
);

type ButtonProps = ComponentProps<'button'> & Required<VariantProps<typeof buttonVariants>>;

export function Button({ variant, size, className, ...props }: ButtonProps): ReactElement {
  return (
    <button type="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}
