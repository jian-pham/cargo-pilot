import { ApiFailure } from '@/common/api/http';

/**
 * The fields of a connection are named `connection.host` in our forms. A call that takes only a connection refuses `host`. This gives
 * both the name of the form, and joins the refusals of several calls, so that each message stands below its field.
 */
export function connectionRefusal(fields: string[], ...errors: unknown[]): ApiFailure | null {
  const failures = errors.filter((error) => error instanceof ApiFailure);
  const [first] = failures;
  if (!first) return null;
  return new ApiFailure({
    ...first.error,
    fields: failures.flatMap(({ error }) => error.fields.map((f) => (fields.includes(f.name) ? { ...f, name: `connection.${f.name}` } : f))),
  });
}
