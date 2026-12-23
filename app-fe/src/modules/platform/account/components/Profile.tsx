'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/DetailList';
import { LocaleSwitch } from '@/common/components/LocaleSwitch';
import { Section } from '@/common/components/Section';
import { ThemeSwitch } from '@/common/components/ThemeSwitch';
import { useAppContext } from '../../hooks';

/** Who is signed in, and how this browser shows the application. An administrator changes the facts, not the user. */
export function Profile() {
  const t = useTranslations();
  const user = useAppContext({ refetchOnMount: false }).data?.data;
  if (!user) return null;
  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <h1 className="text-xl font-semibold">{t('shell.profile')}</h1>
      <Section title={t('profile.account')}>
        <DetailList items={[
          { label: t('profile.name'), value: user.displayName },
          { label: t('login.loginId'), value: user.loginId },
          { label: t('login.tenant'), value: `${user.tenantName} (${user.tenant})` },
          { label: t('profile.office'), value: `${user.office.code} · ${user.office.name}` },
          { label: t('profile.timeZone'), value: user.office.timeZone },
        ]} />
        <p className="text-muted-foreground">{t('profile.whoChanges')}</p>
      </Section>
      <Section title={t('profile.preferences')}>
        <DetailList items={[{ label: t('common.language'), value: <LocaleSwitch /> }, { label: t('theme.label'), value: <ThemeSwitch /> }]} />
        <p className="text-muted-foreground">{t('profile.thisBrowser')}</p>
      </Section>
    </div>
  );
}
