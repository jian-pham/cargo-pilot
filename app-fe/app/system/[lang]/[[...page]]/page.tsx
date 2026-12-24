import { notFound, redirect } from 'next/navigation';
import { formatSystem, parseLanguage } from '@/common/navigation/address';
import { HOME, isPage } from '@/system/shell/pages';

/** Answers 404 for an unknown page. The page itself is drawn by the tab host, which outlives this one. */
export default async function Page({ params }: { params: Promise<{ lang: string; page?: string[] }> }) {
  const { lang, page } = await params;
  if (!page) redirect(formatSystem({ language: parseLanguage(lang), page: HOME }));
  if (!isPage(page.join('/'))) notFound();
  return null;
}
