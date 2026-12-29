import type { useFormContext } from '@/common/form/context';
import { optName, useOpts } from './opts';

/** Marks every field that an option requires and that is empty, and answers whether there is one. */
export function useMissing(form: ReturnType<typeof useFormContext>) {
  const { requires, shows } = useOpts();
  return () => {
    const missing = (Object.keys(form.state.fieldMeta) as never[]).filter((name) => {
      const own = optName(name);
      const value: unknown = form.getFieldValue(name);
      return requires(own) && shows(own, 'form') && (value === null || value === undefined || (typeof value === 'string' && !value.trim()));
    });
    for (const name of missing) form.setFieldMeta(name, (meta) => ({ ...meta, errorMap: { ...meta.errorMap, onSubmit: 'NotBlank' } }));
    return missing.length > 0;
  };
}
