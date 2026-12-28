import type { Page } from '@/common/navigation/page';
import type { Program } from '@/modules/platform/types';
import { ComponentsTrial } from './ComponentsTrial';
import { FreightTrial } from './FreightTrial';
import { RecordTrialList } from './record/RecordTrialList';
import { RecordTrialTab } from './record/RecordTrialTab';

/**
 * Pages to look at and test every shared component, at /u/0/en/COMPONENTS, FREIGHT_TRIAL and RECORD_TRIAL. They are for developers: their
 * texts are not translated, and an application built without NEXT_PUBLIC_TRIAL=on does not have them.
 */
const ON = process.env.NEXT_PUBLIC_TRIAL === 'on';
export const trialPages: Record<string, Page> = ON ? {
  COMPONENTS: { component: ComponentsTrial, open: true },
  FREIGHT_TRIAL: { component: FreightTrial, open: true },
  RECORD_TRIAL: { component: RecordTrialList, open: true },
} : {};
export const trialRecords: Record<string, Page> = ON ? {
  COMPONENTS: { component: ComponentsTrial, open: true },
  RECORD_TRIAL: { component: RecordTrialTab, open: true },
} : {};

const area = { code: 'TRIAL', name: 'Trial' };
/** Their place in the menu, which the backend does not know. */
export const trialPrograms: Program[] = ON
  ? [
    { code: 'COMPONENTS', name: 'All components', area, group: { code: 'TRIAL_FORMS', name: 'Forms' }, controls: [] },
    { code: 'FREIGHT_TRIAL', name: 'Freight lines', area, group: { code: 'TRIAL_GRID', name: 'Grid' }, controls: [] },
    { code: 'RECORD_TRIAL', name: 'Panel and tab', area, group: { code: 'TRIAL_RECORD', name: 'Records' }, controls: [] },
  ]
  : [];
