export type Kind = 'AREA' | 'GROUP' | 'PROGRAM';
/** One entry of a menu as it counts now, see 02-design/menu-management.md, "Bodies". */
export type MenuNode = {
  kind: Kind;
  /** `ADM`, `ADM_ORG`, `ADM_ORG_ROL`: the code of a group has its area in front, because its own is unique in its area only. */
  code: string;
  /** The code to show for a program instead of its own, which a system administrator gave it. */
  alias?: string | null;
  parentCode: string | null; name: string; names: Record<string, string>; icon: string | null; sortOrder: number; hidden: boolean;
  /** Made by this administrator, so it can be deleted. */
  own: boolean;
  /** The fields in which this administrator differs from the layer before. */
  changed: string[];
  /** Can never be hidden: the screens of administration. */
  fixed: boolean;
  /** Of the setting of this administrator, null while there is none. */
  version: number | null;
};
/** Only what was changed is sent, so that a value nobody touched goes on following the standard. */
export type MenuChange = Pick<MenuNode, 'kind' | 'code' | 'version'> & Partial<Pick<MenuNode, 'parentCode' | 'name' | 'names' | 'icon' | 'sortOrder' | 'hidden'>>;
