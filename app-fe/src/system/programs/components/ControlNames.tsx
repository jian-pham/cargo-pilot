import { useLocale } from 'next-intl';
import { nameIn } from '@/common/menu/names';
import type { Control } from '../types';

/** What a role can be given, only to read: the name and the code of each. */
export function ControlNames({ controls }: { controls: Control[] }) {
  const locale = useLocale();
  return <ul>{controls.map((control) => <li key={control.code}>{nameIn(control, locale)} <span className="
    font-mono text-xs text-muted-foreground
  ">{control.code}</span></li>)}</ul>;
}
