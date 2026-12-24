import type { RoleControl } from '@/common/rights/types';

/** A `system` role has every control, and nobody can change it. */
export type Role = { id: number; code: string; name: string; system: boolean; version: number };
/** One role with every control of the company's package, in the order of the menu. */
export type RoleControls = { role: Role; controls: RoleControl[] };
export type RoleInput = { code: string; name: string; controls: string[] };
