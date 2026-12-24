/** In the order in which the backend answers them. */
export const KINDS = ['SEAPORT', 'AIRPORT', 'INLAND'] as const;
export type LocationKind = (typeof KINDS)[number];
export type Location = {
  id: number; code: string; name: string; country: string; kinds: LocationKind[]; timeZone: string; active: boolean; version: number;
};
export type LocationInput = Omit<Location, 'id'>;
