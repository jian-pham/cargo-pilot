import type { ComponentProps } from 'react';
import { Switch } from '@/common/ui/switch';

/**
 * The value of a column with `toggle`. The grid turns it over (`gn-bool`), so that it waits for Save, can be undone and pasted like any
 * other cell. The switch only shows it: it neither changes nor takes the keyboard out of the grid.
 */
export function CellSwitch(props: Pick<ComponentProps<typeof Switch>, 'checked' | 'disabled' | 'aria-label'> & { 'data-testid'?: string }) {
  return (
    // The class is gridnova's.
    // eslint-disable-next-line better-tailwindcss/no-unknown-classes
    <span className="gn-bool inline-flex" onMouseDown={(e) => e.preventDefault()}>
      <Switch size="sm" readOnly aria-readonly={false} tabIndex={-1} {...props} />
    </span>
  );
}
