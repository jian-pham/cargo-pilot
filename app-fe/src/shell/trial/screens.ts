import type { Screen } from '@/common/navigation/screen';
import type { Program } from '@/modules/platform/types';
import { ComponentsTrial } from './ComponentsTrial';
import { FreightTrial } from './FreightTrial';

/**
 * Pages to look at and test every shared component, at /u/0/en/COMPONENTS and FREIGHT_TRIAL. They are for developers: their
 * texts are not translated, and an application built without NEXT_PUBLIC_TRIAL=on does not have them.
 */
export const trialScreens: Screen[] = process.env.NEXT_PUBLIC_TRIAL === 'on'
  ? [
    { program: 'COMPONENTS', open: true, component: ComponentsTrial },
    { program: 'FREIGHT_TRIAL', open: true, component: FreightTrial },
    { program: 'COMPONENTS', record: true, open: true, component: ComponentsTrial },
  ]
  : [];

const area = { code: 'TRIAL', name: 'Trial' };
/** Their place in the menu, which the backend does not know. */
export const trialPrograms: Program[] = process.env.NEXT_PUBLIC_TRIAL === 'on'
  ? [
    { code: 'COMPONENTS', name: 'All components', area, group: { code: 'TRIAL_FORMS', name: 'Forms' }, controls: [] },
    { code: 'FREIGHT_TRIAL', name: 'Freight lines', area, group: { code: 'TRIAL_GRID', name: 'Grid' }, controls: [] },
  ]
  : [];
