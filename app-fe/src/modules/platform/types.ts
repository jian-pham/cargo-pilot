/** The backend also sends a `path`, which nothing uses: the code is the address. */
export type Program = { code: string; name: string };
export type AppContext = { tenant: string; loginId: string; displayName: string; permissions: string[]; programs: Program[] };
