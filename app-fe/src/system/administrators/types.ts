import type { MadeLink } from '@/common/components/account/OneTimeLink';

/** Shapes of app-document/02-design/system-api.md. */
export type Administrator = { id: number; loginId: string; displayName: string; active: boolean; version: number };
export type NewAdministrator = MadeLink & { administrator: Administrator };
export type AdministratorsSaved = { added: NewAdministrator[]; changed: Administrator[] };
