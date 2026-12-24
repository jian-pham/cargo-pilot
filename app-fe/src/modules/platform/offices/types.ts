export type Office = { id: number; code: string; name: string; timeZone: string; activeUsers: number; active: boolean; version: number };
export type OfficeInput = Pick<Office, 'code' | 'name' | 'timeZone' | 'active'>;
