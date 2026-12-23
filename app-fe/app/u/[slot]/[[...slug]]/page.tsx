import { notFound } from 'next/navigation';
import { requestAddress } from '@/common/navigation/request';
import { matchRoute } from '@/shell/routes';

/** Answers 404 for an unknown tab. The screen itself is drawn by the tab host, which outlives this page. */
export default async function Page() {
  if (!matchRoute((await requestAddress()).tab)) notFound();
  return null;
}
