import { readAmount, showAmount } from '@/common/form/amount';
import type { useFormContext } from '@/common/form/context';
import type { FoundWrong } from '@/common/form/labelled';
import { optName, useOpts } from './opts';
import type { Limit } from './sheet';

const isEmpty = (value: unknown) => value === null || value === undefined || (typeof value === 'string' && !value.trim());

/** Text that is no number is for the check of the field itself. */
function beyond(value: unknown, { most, least }: Limit): FoundWrong | null {
  const number = Number(readAmount(String(value)));
  if (most !== undefined && number > Number(most)) return { code: 'atMost', limit: showAmount(most) };
  if (least !== undefined && number < Number(least)) return { code: 'atLeast', limit: showAmount(least) };
  return null;
}

/** Marks every field that an option requires and that is empty, or whose number is beyond the limit of an option, and answers whether there is one. */
export function useOptChecks(form: ReturnType<typeof useFormContext>) {
  const { requires, shows, limit } = useOpts();
  return () => {
    const wrong = (Object.keys(form.state.fieldMeta) as never[]).flatMap((name) => {
      const own = optName(name);
      if (!shows(own, 'form')) return [];
      const value: unknown = form.getFieldValue(name);
      const error = isEmpty(value) ? requires(own) && 'NotBlank' : beyond(value, limit(own));
      return error ? [{ name, error }] : [];
    });
    for (const { name, error } of wrong) form.setFieldMeta(name, (meta) => ({ ...meta, errorMap: { ...meta.errorMap, onSubmit: error } }));
    return wrong.length > 0;
  };
}
