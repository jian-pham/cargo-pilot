import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from './cn';

const styles = cva(
  `
    inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 font-medium transition-colors
    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring
    disabled:pointer-events-none disabled:opacity-50
  `,
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        outline: 'border border-border bg-background hover:bg-sunken',
        ghost: 'hover:bg-accent',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export function Button({ className, variant, type = 'button', ...props }: ComponentProps<'button'> & VariantProps<typeof styles>) {
  return <button type={type} className={cn(styles({ variant }), className)} {...props} />;
}
