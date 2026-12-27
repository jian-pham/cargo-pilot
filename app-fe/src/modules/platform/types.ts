import type { OwnKeys } from '@/common/shortcuts/actions';

export type MenuEntry = { code: string; name: string };
/** An entry of the menu, with the icon that an administrator chose. */
type Placed = MenuEntry & { icon?: string | null };
/** A screen and the two levels of the menu above it. */
export type Program = Placed & { area: Placed; group: Placed;
  /** Which page it opens, by its name in `src/shell/pages.ts`. A system administrator sets it. */
  page?: string | null;
  /** What the address shows instead of the code, such as `partners`. A system administrator sets it. */
  url?: string | null;
  /** Not in the menu, though its address opens: hiding is no right. */
  hidden?: boolean;
  /** What this user may do on the screen. The code of a control is the permission, such as `partner:write`. */
  controls: MenuEntry[];
};
export type AppContext = {
  tenant: string; tenantName: string; loginId: string; displayName: string; office: { code: string; name: string; timeZone: string }; programs: Program[];
  shortcuts: OwnKeys; animations: boolean;
};
