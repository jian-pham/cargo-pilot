'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/common/api/client';
import { Notice } from '@/common/components/feedback/Notice';
import { settingsQuery } from '@/common/settings/queries';

/** Whoever arranged the list for themselves would wonder why it does not change. */
export function OwnColumnsNotice({ place }: { place: string }) {
  const t = useTranslations();
  const { data } = useQuery(settingsQuery(api.get, place));
  return data?.data.ownColumns ? <Notice tone="info">{t('setup.ownColumns', { back: t('common.companyColumns') })}</Notice> : null;
}
