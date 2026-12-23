import { notFound } from 'next/navigation';
import { matchRoute } from '@/shell/routes';

/** Answers 404 for an unknown path. The screen itself is drawn by the tab host, which outlives this page. */
export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  if (!matchRoute(`/${((await params).slug ?? []).join('/')}`)) notFound();
  return null;
}
