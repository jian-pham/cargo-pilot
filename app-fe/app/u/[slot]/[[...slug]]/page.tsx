import { notFound } from 'next/navigation';
import { looksLikeUrl, tabOfUrl } from '@/common/navigation/address';
import { requestAddress } from '@/common/navigation/request';
import { serverContext } from '@/modules/platform/server';
import { isMissing, matchRoute } from '@/shell/routes';

/** Answers 404 for an unknown tab, and for a program without a page. The screen itself is drawn by the tab host, which outlives this page. */
export default async function Page() {
  const { account, tab } = await requestAddress();
  const programs = account === null ? undefined : (await serverContext(account))?.data.programs;
  // Without the programs of the user only the form is checked. The browser gets them and says the rest.
  if (programs ? isMissing(matchRoute(tabOfUrl(tab, programs), programs), programs) : !matchRoute(tab) && !looksLikeUrl(tab)) notFound();
  return null;
}
