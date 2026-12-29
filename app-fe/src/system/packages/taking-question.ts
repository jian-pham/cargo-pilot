import type { useTranslations } from 'next-intl';
import type { SaveQuestion } from '@/common/components/feedback/saveQuestion';
import type { TableChanges } from '@/common/grid/tableEditing';
import type { Package } from './types';

/** Before saving: a change reaches every company that has the package, and what it loses is said first. `namesOf` gives what programs are called. */
export function takingQuestion({ changed, before }: TableChanges<Package>, namesOf: (codes: string[]) => string, t: ReturnType<typeof useTranslations<'packages'>>): SaveQuestion | undefined {
  const count = before.reduce((sum, { tenants }) => sum + tenants, 0);
  if (!count) return undefined;
  const taken = before.flatMap(({ code, tenants, programs: had }, i) => {
    const gone = tenants ? had.filter((one) => !changed[i]!.programs.includes(one)) : [];
    return gone.length ? [{ code, tenants, gone: namesOf(gone) }] : [];
  });
  if (!taken[0]) return { text: t('reach', { count }) };
  const lost = taken.length > 1 ? taken.map(({ code, gone }) => t('takeOf', { code, programs: gone })).join('; ') : taken[0].gone;
  return { title: t('takeTitle'), text: t('takeText', { programs: lost, count: taken.reduce((sum, { tenants }) => sum + tenants, 0) }), action: t('take'), danger: true };
}
