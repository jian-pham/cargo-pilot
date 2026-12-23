/** Shapes of app-document/02-design/system-api.md. */
export type Customer = { id: number; code: string; name: string; contact: string | null; state: 'ACTIVE' | 'SUSPENDED'; tenants: number; version: number };
export type CustomerInput = { code: string; name: string; contact: string | null };
