import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/common/utils';

const styles = cva(
  'inline-flex items-center justify-center gap-2 rounded-md px-3 h-9 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 disabled:pointer-events-none',
  {
    variants: {
      variant: {
        primary: 'bg-brand text-white hover:bg-brand/90',
        outline: 'border border-line bg-white hover:bg-surface',
        ghost: 'hover:bg-line/60',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export function Button({ className, variant, type = 'button', ...props }: ComponentProps<'button'> & VariantProps<typeof styles>) {
  return <button type={type} className={cn(styles({ variant }), className)} {...props} />;
}
