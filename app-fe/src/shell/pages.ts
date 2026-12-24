import type { Page } from '@/common/navigation/page';
import { locations } from '@/modules/master/location';
import { partners } from '@/modules/master/partner';
import { profile } from '@/modules/platform/account';
import { activities } from '@/modules/platform/history';
import { menu, programs } from '@/modules/platform/menu';
import { offices } from '@/modules/platform/offices';
import { options } from '@/modules/platform/options';
import { role, roles } from '@/modules/platform/roles';
import { users } from '@/modules/platform/users';
import { trialPages, trialRecords } from './trial/screens';

/**
 * The only index of the tenants' pages: which code opens which page. The imports above say in which folder it is. The database knows
 * the code and the names of a program and nothing of its page; a code that is not here opens "This screen is not built yet".
 */
export const PAGES: Record<string, Page> = {
  ADM_LOG_ACT: activities,
  ADM_MNU_MST: menu,
  ADM_MNU_PGM: programs,
  // Which screens and buttons a role has is set where the role is. This entry of the menu leads to the same list.
  ADM_MNU_ROL: roles,
  ADM_ORG_OFC: offices,
  ADM_ORG_ROL: roles,
  ADM_ORG_USR: users,
  ADM_SYS_OPT: options,
  MDM_CMP_PTN: partners,
  MDM_LOC_LCN: locations,
  PROFILE: profile,
  ...trialPages,
};

/** The pages of one record in a tab of its own, such as ADM_ORG_ROL_5. Other records open beside their list (ADR 0026). */
export const RECORD_PAGES: Record<string, Page> = {
  ADM_ORG_ROL: role,
  ...trialRecords,
};
