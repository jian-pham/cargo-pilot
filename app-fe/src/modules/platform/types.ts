import type { ScreenButton } from '@/common/buttons/types';
import type { OwnKeys } from '@/common/shortcuts/actions';

export type MenuEntry = { code: string; name: string };
/** An entry of the menu, with the icon that an administrator chose. */
type Placed = MenuEntry & { icon?: string | null };
/** A screen and the two levels of the menu above it. */
export type Program = Placed & { area: Placed; group: Placed;
  /** The code that a system administrator gave it, shown instead of its own (ADR 0033). */
  alias?: string | null;
  /** What the address shows instead of the code, such as `partners`. A system administrator sets it. */
  url?: string | null;
  /** Not in the menu, though its address opens: hiding is no right. */
  hidden?: boolean;
  /** What this user may do on the screen. The code of a control is the permission, such as `partner:write`. */
  controls: MenuEntry[];
  /** The buttons of the screen that this user has, in their order. */
  buttons?: ScreenButton[];
};
export type AppContext = {
  tenant: string; tenantName: string; loginId: string; displayName: string; office: { code: string; name: string; timeZone: string }; programs: Program[];
  shortcuts: OwnKeys; animations: boolean;
};
