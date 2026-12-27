import type { Named } from '@/common/menu/names';

/** What can be done on the screen. `code` is the right to it, such as `invoice:write`. */
export type Control = Named & { code: string };
/** `fixed` cannot be turned off: the screens of administration. */
export type Program = {
  /** It never changes. `alias` is what a system administrator typed instead, and everyone reads (ADR 0033). */
  code: string; alias?: string | null;
  /** The main one. The standard menu may call it otherwise, also in other languages. */
  name: string; active: boolean; fixed: boolean;
  /** In packages. Any other belongs to every company. */
  sold: boolean;
  /** What the address shows instead of the code, such as `partners`. */
  url: string | null;
  /** How many packages have it. */
  packages: number;
  /** Added by a system administrator, not by a release. Only such a one can be deleted, and get other rights. */
  own?: boolean;
  /** The product keeps this code for a screen that is not built. It is only read, until it is added. */
  reserved?: boolean;
  /** The plain rights, such as opening the screen. */
  controls: Control[];
  /** All that a role can be given: the rights, and every button that was set for the screen. */
  buttons: Control[];
  /** Null for a reserved one. */
  version: number | null;
};
