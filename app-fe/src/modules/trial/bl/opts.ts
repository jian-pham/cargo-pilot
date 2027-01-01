import type { OptSheet } from '@/common/logic/sheet';

/** What options change on the screen of a bill of lading. What they do when one is saved is in the backend, in a `Step` class each. */
export const BL_OPTS: OptSheet = {
  'bl.number': { TYPED: { require: ['number'] }, GIVEN: { hide: ['form.number'] } },
  'bl.customs': { COMPLETE: { require: ['consignee', 'discharge', 'commodity'] } },
  'bl.totals': { TYPED: { hide: ['cargoSums'] }, CONTAINERS: { hide: ['form.packages', 'form.weightKg', 'form.volumeCbm'] } },
  'bl.tax': { NONE: { hide: ['vatPercent', 'tax'] } },
  'bl.parts': { SHORT: { hide: ['marksTab', 'costsTable', 'payable', 'profit'] } },
};
