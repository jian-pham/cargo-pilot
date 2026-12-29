import type { MadeLink } from '@/common/components/account/OneTimeLink';

type Named = { code: string; name: string };
export type User = {
  id: number; loginId: string; displayName: string; email: string | null; office: Named & { timeZone: string }; roles: Named[]; language: string; active: boolean;
  version: number;
};
/** Office and roles are named by their codes. */
export type UserInput = { loginId: string; displayName: string; email: string; office: string; roles: string[]; language: string; active: boolean };
export type NewUser = MadeLink & { user: User };
/** `most` is what the package allows. */
export type UserLimit = { active: number; most: number };
