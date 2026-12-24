import type { RoleControl } from '@/common/rights/types';

export type StartingRole = { code: string; name: string };
export type StartingRights = { role: StartingRole; controls: RoleControl[]; version: number };
