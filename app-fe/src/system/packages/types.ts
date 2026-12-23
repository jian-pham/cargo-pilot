/** Shapes of app-document/02-design/system-api.md. */
export type Program = { code: string; name: string };
export type Package = { id: number; code: string; name: string; maxUsers: number; programs: string[]; tenants: number; version: number };
export type PackageInput = { code: string; name: string; maxUsers: number; programs: string[] };
