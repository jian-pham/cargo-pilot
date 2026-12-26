import {
  BoxesIcon, CalculatorIcon, ChartLineIcon, DatabaseIcon, FileTextIcon, FolderIcon, GlobeIcon, HandshakeIcon, HeadsetIcon, type LucideIcon, PlaneIcon, ShieldIcon, ShipIcon,
  StarIcon, TruckIcon, UsersIcon, WarehouseIcon,
} from 'lucide-react';
import type { MenuNode } from './types';

/** What an entry can be given. The names are stored, so one is never renamed. Their texts are in `menuEditor.icons`. */
export const MENU_ICONS: Record<string, LucideIcon> = {
  folder: FolderIcon, handshake: HandshakeIcon, ship: ShipIcon, plane: PlaneIcon, boxes: BoxesIcon, warehouse: WarehouseIcon, truck: TruckIcon, headset: HeadsetIcon,
  calculator: CalculatorIcon, chart: ChartLineIcon, database: DatabaseIcon, shield: ShieldIcon, file: FileTextIcon, users: UsersIcon, globe: GlobeIcon, star: StarIcon,
};
/** The areas of the product, while nobody chose another icon. */
const OF_AREA: Record<string, string> = {
  SAL: 'handshake', OCE: 'ship', AIR: 'plane', IVT: 'boxes', WHS: 'warehouse', TRP: 'truck', SUP: 'headset', ACC: 'calculator', PFM: 'chart', MDM: 'database', ADM: 'shield',
};
export const iconName = (area: string, icon?: string | null) => (icon && icon in MENU_ICONS ? icon : OF_AREA[area] ?? 'folder');
/** A group or a program has an icon only when somebody chose one. This takes it away again, and is stored like the name of an icon. */
export const NO_ICON = 'none';
export const iconOf = ({ kind, code, icon }: Pick<MenuNode, 'kind' | 'code' | 'icon'>) => (kind === 'AREA' ? iconName(code, icon) : icon && icon in MENU_ICONS ? icon : NO_ICON);
