import { type Changes, screenStep } from '@/common/gate/spec';
import type { BlValues } from '../../form/values';

type Fill = (bl: BlValues) => Changes<BlValues>;
const empty: Fill = (bl) => ({ shipper: bl.shipper || bl.customer, notifyParty: bl.notifyParty || bl.consignee });
const same: Fill = ({ customer }) => ({ shipper: customer });
/** One that was filled in goes on with its source. One that the user typed stays, also where both say the same for a moment. */
const follow = (own: string, was: string, source: string, typed: boolean) => (!own || (own === was && !typed) ? source : own);

/** bl.parties: who is the shipper, and the notify party. `BlPartiesStep` does the same when it is saved. */
export const partiesStep = screenStep<BlValues>('bl.parties', {
  FILLED: {
    afterLoad: empty,
    change: {
      customer: (bl, was, typed) => ({ shipper: follow(bl.shipper, was.customer, bl.customer, typed('shipper')) }),
      consignee: (bl, was, typed) => ({ notifyParty: follow(bl.notifyParty, was.consignee, bl.consignee, typed('notifyParty')) }),
    },
    beforeSubmit: empty,
  },
  SAME: { afterLoad: same, change: { customer: same } },
});
