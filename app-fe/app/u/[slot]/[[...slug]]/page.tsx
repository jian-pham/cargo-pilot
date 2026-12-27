import { notFound } from 'next/navigation';
import { requestAddress } from '@/common/navigation/request';
import { serverContext } from '@/modules/platform/server';
import { isMissing, matchRoute } from '@/shell/routes';

/** Answers 404 for an unknown tab, and for a program without a page. The screen itself is drawn by the tab host, which outlives this page. */
export default async function Page() {
  const { account, tab } = await requestAddress();
  if (!matchRoute(tab)) notFound();
  const programs = account === null ? [] : (await serverContext(account))?.data.programs ?? [];
  if (isMissing(matchRoute(tab, programs), programs)) notFound();
  return null;
}
