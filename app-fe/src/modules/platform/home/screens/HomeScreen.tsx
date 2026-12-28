'use client';
import { useTranslations } from 'next-intl';
import { Ship } from '@/common/art/Ship';
import { Card, CardContent } from '@/common/ui/card';
import { useAppContext } from '../../hooks';

export function HomeScreen() {
  const t = useTranslations('shell');
  // The shell draws screens only once it has the context, so opening this one need not ask again.
  const { data } = useAppContext({ refetchOnMount: false });
  return (
    <Card className="mx-auto max-w-4xl">
      <CardContent className="flex flex-wrap items-center justify-between gap-8 p-6">
        <div>
          <p className="text-muted-foreground">{data?.data.tenantName}</p>
          <h1 className="mt-1 text-2xl font-semibold">{t('welcome', { name: data?.data.displayName ?? '' })}</h1>
          <p className="mt-2 text-muted-foreground">{t('pickScreen')}</p>
        </div>
        <Ship />
      </CardContent>
    </Card>
  );
}
