import { ApiFailure } from '@/common/api/http';

/** What the form found wrong itself, in the way of an answer of the backend: most of its fields are not on the page when it is checked. `wrong` holds keys of `fieldErrors` by field. */
const refusalOf = (wrong: Record<string, string>, text: (key: 'invalid') => string) =>
  new ApiFailure({ code: 'invalid', status: 422, message: '', detail: '', fields: Object.entries(wrong).map(([name, code]) => ({ name, code, message: text(code as 'invalid') })) });

/** What the form shows as refused: what it found wrong itself, or else the last answer of the backend. */
export function refusalNow(wrong: Record<string, string>, error: unknown, text: (key: 'invalid') => string) {
  const correcting = Object.keys(wrong).length > 0;
  const refusal = correcting ? refusalOf(wrong, text) : error;
  const fields = refusal instanceof ApiFailure ? refusal.error.fields : [];
  return {
    refusal,
    /** The form knows by itself what is wrong, so an older answer of the backend is not shown. */
    correcting,
    fields,
    /** What is wrong with one field. */
    messageOf: (name: string) => fields.find((one) => one.name === name)?.message,
  };
}
