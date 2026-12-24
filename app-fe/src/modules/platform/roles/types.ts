/** A `system` role has every control, and nobody can change it. */
export type Role = { id: number; code: string; name: string; system: boolean; version: number };
export type RoleControl = { code: string; name: string; programCode: string | null; programName: string | null; given: boolean };
/** One role with every control of the company's package, in the order of the menu. */
export type RoleControls = { role: Role; controls: RoleControl[] };
export type RoleInput = { code: string; name: string; controls: string[] };
