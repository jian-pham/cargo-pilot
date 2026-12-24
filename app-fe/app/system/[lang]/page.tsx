import { redirect } from 'next/navigation';
import { formatSystem, parseLanguage } from '@/common/navigation/address';

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  redirect(formatSystem({ language: parseLanguage((await params).lang), page: 'tenants' }));
}
