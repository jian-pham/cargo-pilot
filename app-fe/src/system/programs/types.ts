import type { Named } from '@/common/menu/names';

/** What can be done on the screen. `code` is the right to it, such as `invoice:write`. */
export type Control = Named & { code: string };
/** `fixed` cannot be turned off: the screens of administration. */
export type Program = {
  code: string;
  /** The main one. The standard menu may call it otherwise, also in other languages. */
  name: string; active: boolean; fixed: boolean;
  /** In packages. Any other belongs to every company. */
  sold: boolean;
  /** Which page of the tenants' site it opens, such as `modules/master/partner`. */
  page: string | null;
  /** What the address shows instead of the code, such as `partners`. */
  url: string | null;
  /** How many packages have it. */
  packages: number;
  /** Added by a system administrator, not by a release. Only such a one can be deleted, and get other buttons. */
  own?: boolean;
  /** The product keeps this code for a screen that is not built. It is only read, until it is added. */
  reserved?: boolean;
  controls: Control[];
  /** Null for a reserved one. */
  version: number | null;
};
