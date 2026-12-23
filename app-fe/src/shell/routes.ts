import type { Fetcher } from '@/common/types';
import { partnerListQuery, partnerQuery } from '@/modules/master/partner/queries';
import { contextQuery } from '@/modules/platform/queries';

export type Route = { screen: 'home' | 'partnerList' | 'partnerForm'; program: string | null; id?: string };

/** The one place that knows which path is which screen. null is a 404. */
export function matchRoute(path: string): Route | null {
  if (path === '/') return { screen: 'home', program: null };
  if (path === '/partners') return { screen: 'partnerList', program: 'PARTNER' };
  const partner = /^\/partners\/(new|[1-9]\d{0,17})$/.exec(path);
  if (partner) return { screen: 'partnerForm', program: 'PARTNER', id: partner[1] };
  return null;
}

/** What the server loads so the first HTML already holds the screen's data. */
export function queriesFor(route: Route | null, get: Fetcher) {
  switch (route?.screen) {
    case 'partnerList': return [contextQuery(get), partnerListQuery(get)];
    case 'partnerForm': return route.id === 'new' ? [contextQuery(get)] : [contextQuery(get), partnerQuery(get, route.id!)];
    default: return [contextQuery(get)];
  }
}
