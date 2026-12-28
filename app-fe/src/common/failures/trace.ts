import { cleanTrace } from './clean';

let last: string | undefined;

/** The trace id of a refused call: the backend writes it on every line about that call. */
export function noteTrace(id: unknown) {
  const trace = cleanTrace(id);
  if (trace) last = trace;
  return trace;
}
export const lastTrace = () => last;
