import { type LineColumn } from '@/common/gate/lines';
import { screenGate } from '@/common/gate/spec';
import type { OpenGate } from '@/common/gate/useScreenGate';
import { BL_OPTS } from './options/opts';
import { blChargesQuery } from './queries';
import { partiesStep } from './options/steps/parties';
import type { Bl, BlInput } from './types';
import { type BlValues, inputOf, LINE_COLUMNS, valuesOf } from './form/values';

/** The screen of a bill of lading. What companies do differently is in the sheet and the steps, and nowhere else. */
export const blGate = screenGate<Bl, BlValues, BlInput>({
  program: 'ACC_OPR_DBL', write: 'demo-bl:write', path: '/demo-bls', texts: 'demoBl',
  sheet: BL_OPTS, steps: [partiesStep],
  titleOf: ({ number }) => number ?? '', valuesOf, inputOf, needs: (get) => [blChargesQuery(get)],
  lines: LINE_COLUMNS satisfies Record<string, LineColumn[]>,
  parts: [{ key: 'booking' }, { key: 'containers', fields: ['containers'] }, { key: 'marks', fields: ['marks', 'goods'] }, { key: 'freight', fields: ['charges', 'agentCharges', 'costs'] }],
  above: ['number', 'masterNumber', 'bookingNumber', 'salesPerson'],
});
/** An open one, for the parts of its page. */
export type OpenBl = OpenGate<Bl, BlValues, BlInput>;
