'use client';
import { useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';

/** Shows the menu as somebody with this role sees it. `sees` is null while its rights are on their way. */
export type Viewer = { roles: { value: string; label: string }[]; role: string | null; onRole: (role: string | null) => void; sees: ((program: string) => boolean) | null };

export function ViewerSelect({ viewer: { roles, role, onRole } }: { viewer: Viewer }) {
  const t = useTranslations('menuEditor');
  const all = [{ value: null, label: t('everything') }, ...roles];
  return (
    <Select items={all} value={role} onValueChange={onRole}>
      <SelectTrigger data-testid="viewer" aria-label={t('viewer')} className="w-56"><SelectValue /></SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {all.map(({ value, label }) => <SelectItem key={value ?? ''} value={value}>{label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
