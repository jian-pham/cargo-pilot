import type { Screen } from '@/common/navigation/screen';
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
