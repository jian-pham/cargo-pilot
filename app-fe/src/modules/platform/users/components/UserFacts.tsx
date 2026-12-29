'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import type { User } from '../types';

export function UserFacts({ user }: { user: User }) {
  const t = useTranslations('user');
  const common = useTranslations('common');
  return (
    <DetailList items={[
      { label: t('displayName'), value: user.displayName },
      { label: t('email'), value: user.email },
      { label: t('office'), value: user.office.name },
      { label: t('roles'), value: user.roles.map(({ name }) => name).join(', ') },
      { label: common('language'), value: LANGUAGE_OPTIONS.find(({ value }) => value === user.language)?.label },
    ]} />
  );
}
