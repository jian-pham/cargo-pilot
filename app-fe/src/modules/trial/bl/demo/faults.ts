import { ApiFailure } from '@/common/api/failure';
import type { Envelope } from '@/common/api/types';
import type { Chosen } from '@/common/gate/spec';
import { blGate } from '../gate';
import type { Bl } from '../types';

/** Ways to break the gate of a bill on purpose, to see that nothing is saved then (02-design/demo-bill-of-lading.md, "Break the gate"). */
export const FAULTS = ['none', 'settings', 'option', 'charges', 'old'] as const;
export type Fault = (typeof FAULTS)[number];
type Query<T> = { queryKey: string[]; queryFn: () => Promise<Envelope<T>> };

let broken = 0;
const fail = (): never => { throw new ApiFailure({ status: 500, code: 'internal', message: '', detail: 'broken on purpose', fields: [] }); };
/** A number, because that cannot be tried: what is tried counts for the screen and the backend alike. */
const older = (choices: Chosen): Chosen => ({ ...choices, 'bl.most-packages': String(Number(choices['bl.most-packages']) * 2) });
const withoutTax = (choices: Chosen): Chosen => Object.fromEntries(Object.entries(choices).filter(([name]) => name !== 'bl.tax'));
/** Whoever asks again gets what counts, as after a change by the system administrator. */
function firstOnly<T>(change: (data: T) => T) {
  let done = false;
  return (data: T) => { const first = !done; done = true; return first ? change(data) : data; };
}

/** The same gate with one wrong answer. All that deals with the answer is the real code. The answers have keys of their own, so no other screen gets one. */
export function breakGate(fault: Fault): typeof blGate {
  const mark = `broken ${++broken}`;
  const changed = <T>({ queryKey, queryFn }: Query<T>, change: (data: T) => T): Query<T> => (
    { queryKey: [...queryKey, mark], queryFn: async () => { const answer = await queryFn(); return { ...answer, data: change(answer.data) }; } });
  const oldSettings = firstOnly(older);
  const oldBill = firstOnly((bl: Bl) => ({ ...bl, choices: older(bl.choices) }));
  switch (fault) {
    case 'none': return blGate;
    case 'settings': return { ...blGate, settings: (get) => changed(blGate.settings(get), fail) };
    case 'option': return { ...blGate, settings: (get) => changed(blGate.settings(get), withoutTax) };
    case 'charges': return { ...blGate, needs: (get) => blGate.needs(get).map((query) => changed(query, fail)) };
    case 'old': return { ...blGate, settings: (get) => changed(blGate.settings(get), oldSettings), one: (get, id) => changed(blGate.one(get, id), oldBill) };
  }
}
