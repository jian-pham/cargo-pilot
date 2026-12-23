export type Program = { code: string; path: string; name: string };
export type AppContext = { tenant: string; loginId: string; displayName: string; permissions: string[]; programs: Program[] };
