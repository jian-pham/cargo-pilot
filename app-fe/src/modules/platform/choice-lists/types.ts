import type { Named } from '@/common/menu/names';

/** A list that the product declares. A company adds its own choices only to an open one. `screens` are the names of those that use it. */
export type ChoiceList = { code: string; name: string; kind: 'OPEN' | 'FIXED'; screens: string[] };

/** One choice as its administrator sees it. The code never changes. One of the `product` is never deleted, only made inactive. */
export type ListChoice = Named & { id: number; code: string; sortOrder: number; active: boolean; product: boolean; remark: string | null; version: number };
