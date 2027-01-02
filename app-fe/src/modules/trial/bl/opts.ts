import type { OptSheet } from '@/common/logic/sheet';

/**
 * What options change on the screens of a bill of lading, as far as it can be said in data. What they do to the values of the form is in `steps/`, and what they do when one is
 * saved in the backend, in a `Step` class each.
 */
export const BL_OPTS: OptSheet = {
  'bl.number': { TYPED: { require: ['number'] }, GIVEN: { hide: ['form.number'] } },
  'bl.parties': { SAME: { lock: ['shipper'] } },
  'bl.customs': { COMPLETE: { require: ['consignee', 'discharge', 'commodity'] } },
  'bl.totals': { TYPED: { hide: ['cargoSums'] }, CONTAINERS: { hide: ['form.packages', 'form.weightKg', 'form.volumeCbm'] } },
  'bl.most-packages': { '*': { most: ['packages'] } },
  'bl.tax': { NONE: { hide: ['vatPercent', 'tax'] } },
  'bl.currencies': { OWN: { hide: ['currency', 'exchangeRate', 'exchangeDay', 'localAmount'] } },
  'bl.fees': { NONE: { hide: ['button.portFee', 'button.truckFee'] }, PORT: { hide: ['button.truckFee'] } },
  'bl.kind': { NO_ORIGINAL: { offer: { kind: ['SURRENDERED', 'SEAWAY'] }, start: { kind: 'SEAWAY' } } },
  'bl.delete': { WARNED: { question: { delete: 'demoBl.deleteWarning' } }, NEVER: { hide: ['button.delete'] } },
  'bl.next': { NEW: { after: 'new' }, LIST: { after: 'list' } },
  'bl.parts': { SHORT: { hide: ['marksTab', 'costs', 'payable', 'profit'] } },
};
