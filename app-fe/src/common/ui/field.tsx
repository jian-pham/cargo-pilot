import { type ComponentProps, useId } from 'react';
import { cn } from '@/common/utils';

/** A labelled input. The error is tied to the input so a screen reader announces it. */
export function Field({ label, error, className, ...props }: ComponentProps<'input'> & { label: string; error?: string }) {
  const id = useId();
  return (
    <div className={cn('grid gap-1', className)}>
      <label htmlFor={id} className="font-medium">{label}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="h-9 w-full rounded-md border border-line bg-white px-3 focus-visible:outline-2 focus-visible:outline-brand disabled:bg-surface aria-invalid:border-danger"
        {...props}
      />
      {error && <p id={`${id}-error`} className="text-danger">{error}</p>}
    </div>
  );
}
