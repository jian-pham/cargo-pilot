'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/common/api/client';
import { contextQuery } from './queries';

export function HomeScreen() {
  const t = useTranslations('shell');
  // The shell draws screens only once it has the context, so opening this one need not ask again.
  const { data } = useQuery({ ...contextQuery(api), refetchOnMount: false });
  return (
    <>
      <h1 className="text-xl font-semibold">{t('welcome', { name: data?.data.displayName ?? '' })}</h1>
      <p className="mt-2 text-muted">{t('pickScreen')}</p>
    </>
  );
}
