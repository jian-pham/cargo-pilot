import type { OwnKeys } from '@/common/shortcuts/actions';

export type MenuEntry = { code: string; name: string };
/** A screen and the two levels of the menu above it. The backend also sends a `path`, which nothing uses: the code is the address. */
export type Program = MenuEntry & { area: MenuEntry & { icon?: string | null }; group: MenuEntry;
  /** Not in the menu, though its address opens: hiding is no right. */
  hidden?: boolean;
  /** What this user may do on the screen. The code of a control is the permission, such as `partner:write`. */
  controls: MenuEntry[];
};
export type AppContext = {
  tenant: string; tenantName: string; loginId: string; displayName: string; office: { code: string; name: string; timeZone: string }; programs: Program[];
  shortcuts: OwnKeys; animations: boolean;
};
