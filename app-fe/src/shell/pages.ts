import type { Page } from '@/common/navigation/page';
import { locations } from '@/modules/master/location';
import { partners } from '@/modules/master/partner';
import { profile } from '@/modules/platform/account';
import { choiceLists } from '@/modules/platform/choice-lists';
import { activities } from '@/modules/platform/history';
import { menu, programs } from '@/modules/platform/menu';
import { offices } from '@/modules/platform/offices';
import { options } from '@/modules/platform/options';
import { role, roles } from '@/modules/platform/roles';
import { users } from '@/modules/platform/users';
import { trialBills } from '@/modules/trial/bill';
import { demoBl, demoBls } from '@/modules/trial/bl';
import { demoForm, demoGrid, demoLines } from '@/modules/trial/order';
import { trialPages, trialRecords } from './trial/screens';

/**
 * Which page opens for which code (ADR 0033). The codes of the programs are set on the screen Programs and stand in the database. A program whose
 * code is not here is answered with 404.
 */
export const PAGES: Record<string, Page> = {
  MDM_LOC_LCN: locations,
  MDM_CMP_PTN: partners,
  ADM_LOG_ACT: activities,
  ADM_MNU_MST: menu,
  ADM_MNU_PGM: programs,
  ADM_MNU_ROL: roles,
  ADM_ORG_OFC: offices,
  ADM_SYS_MCD: choiceLists,
  ADM_SYS_OPT: options,
  ADM_ORG_ROL: roles,
  ADM_ORG_USR: users,
  ACC_OPR_TRL: trialBills,
  ACC_OPR_DFM: demoForm,
  ACC_OPR_DFG: demoLines,
  ACC_OPR_DGR: demoGrid,
  ACC_OPR_DBL: demoBls,
};

/** The pages of one record in a tab of its own, such as ADM_ORG_ROL_5, by the code of the program with its list. Other records open beside their list (ADR 0026). */
export const RECORD_PAGES: Record<string, Page> = {
  ADM_ORG_ROL: role,
  ADM_MNU_ROL: role,
  ACC_OPR_DBL: demoBl,
};

/** Those that are no program, by what stands in the address. The database does not know them. */
export const OWN_PAGES: Record<string, Page> = { PROFILE: profile, ...trialPages };
export const OWN_RECORD_PAGES: Record<string, Page> = trialRecords;
