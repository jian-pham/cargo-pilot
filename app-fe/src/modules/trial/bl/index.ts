import { choicesQuery } from '@/common/logic/queries';
import { parseListSearch } from '@/common/navigation/address';
import type { Page } from '@/common/navigation/page';
import { blGate } from './gate';
import { blChargesQuery, blListQuery, blOptionsQuery } from './queries';
import { BlForm } from './screens/BlForm';
import { BlList } from './screens/BlList';

/** To try options on a large screen, made like that of a bill of lading (ADR 0038). It is no design of a shipment. */
export const demoBls: Page = { component: BlList, queries: (get, _, search) => [choicesQuery(get), blListQuery(get, parseListSearch(search))] };
/** One of them, in a tab of its own (ADR 0026). */
export const demoBl: Page = { component: BlForm, queries: (get, id) => [...blGate.queries(get, id), blOptionsQuery(get), blChargesQuery(get)] };
