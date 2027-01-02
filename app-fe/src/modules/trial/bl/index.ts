import { choicesQuery } from '@/common/logic/queries';
import { parseListSearch } from '@/common/navigation/address';
import type { Page } from '@/common/navigation/page';
import { DemoBl } from './demo/DemoBl';
import { blOptionsQuery } from './demo/queries';
import { blGate } from './gate';
import { BlList } from './list/BlList';
import { blListQuery } from './queries';

/** To try options on a large screen, made like that of a bill of lading (ADR 0038). It is no design of a shipment. */
export const demoBls: Page = { component: BlList, queries: (get, _, search) => [choicesQuery(get), blListQuery(get, parseListSearch(search))] };
/** One of them, in a tab of its own (ADR 0026). */
export const demoBl: Page = { component: DemoBl, queries: (get, id) => [...blGate.queries(get, id), blOptionsQuery(get)] };
