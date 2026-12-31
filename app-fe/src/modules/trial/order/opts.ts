import type { OptSheet } from '@/common/logic/sheet';

/** What the options of the demo change on its three screens. What they do when an order is saved is in the backend, in a `Step` class each. */
export const DEMO_OPTS: OptSheet = {
  'demo.tax': {
    NONE: { hide: ['taxNumber', 'vatPercent', 'tax', 'withheld'] },
    VAT: { hide: ['withheld'], require: ['taxNumber', 'vatPercent'], label: { taxNumber: 'demoOrder.vatNumber', vatPercent: 'demoOrder.vatPercent', tax: 'demoOrder.vat' } },
    IVA: { require: ['taxNumber', 'vatPercent'], label: { taxNumber: 'demoOrder.rfc', vatPercent: 'demoOrder.ivaPercent', tax: 'demoOrder.iva' } },
  },
  'demo.currency': { OWN: { hide: ['currency', 'rate', 'localTotal'] } },
  'demo.place': { CITY: { hide: ['port'] }, PORT: { hide: ['city'], require: ['port'] } },
  'demo.number': { TYPED: { require: ['number'] }, GIVEN: { hide: ['form.number'] } },
  'demo.ask': { ON: { ask: 'demoOrder.ask' } },
  'demo.next': { NEW: { after: 'new' }, LIST: { after: 'list' } },
  'demo.columns': { SHORT: { hide: ['grid.invoiceNumber', 'grid.taxNumber', 'grid.note', 'grid.net', 'grid.tax', 'grid.withheld', 'grid.tasks'] } },
  'demo.summary': { OFF: { hide: ['summary'] } },
};
