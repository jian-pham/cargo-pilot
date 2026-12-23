export type MenuEntry = { code: string; name: string };
/** A screen and the two levels of the menu above it. The backend also sends a `path`, which nothing uses: the code is the address. */
export type Program = MenuEntry & { area: MenuEntry; group: MenuEntry };
export type AppContext = { tenant: string; loginId: string; displayName: string; office: { code: string; name: string; timeZone: string }; permissions: string[]; programs: Program[] };
