/** `name` is in the language of the reader. `fixed` cannot be turned off: the screens of administration. */
export type Program = {
  code: string; name: string; nameEn: string; nameVi: string; active: boolean; fixed: boolean;
  /** In packages. Any other belongs to every company. */
  sold: boolean;
  /** How many packages have it. */
  packages: number;
  controls: { code: string; name: string }[]; version: number;
};
