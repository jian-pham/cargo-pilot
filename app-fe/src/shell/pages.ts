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
 * The pages that there are, each under the folder it is in. It only declares them: which program opens which page is set on the screen Programs
 * and stands in the database (ADR 0031). A program whose page is not here is answered with 404.
 */
export const PAGES: Record<string, Page> = {
  'modules/master/location': locations,
  'modules/master/partner': partners,
  'modules/platform/history': activities,
  'modules/platform/menu': menu,
  'modules/platform/menu/programs': programs,
  'modules/platform/offices': offices,
  'modules/platform/options': options,
  'modules/platform/roles': roles,
  'modules/platform/users': users,
};

/** The pages of one record in a tab of its own, such as ADM_ORG_ROL_5, by the page of its list. Other records open beside their list (ADR 0026). */
export const RECORD_PAGES: Record<string, Page> = {
  'modules/platform/roles': role,
};

/** Those that are no program, by what stands in the address. The database does not know them. */
export const OWN_PAGES: Record<string, Page> = { PROFILE: profile, ...trialPages };
export const OWN_RECORD_PAGES: Record<string, Page> = trialRecords;
