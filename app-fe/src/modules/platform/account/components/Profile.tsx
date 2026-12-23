'use client';
import { useTranslations } from 'next-intl';
import { Facts, Section } from '@/common/components/Facts';
import { LocaleSwitch } from '@/common/components/LocaleSwitch';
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
        <Facts of={[
          [t('profile.name'), user.displayName],
          [t('login.loginId'), user.loginId],
          [t('login.tenant'), user.tenant],
          [t('profile.office'), `${user.office.code} · ${user.office.name}`],
          [t('profile.timeZone'), user.office.timeZone],
        ]} />
        <p className="text-muted-foreground">{t('profile.whoChanges')}</p>
      </Section>
      <Section title={t('profile.preferences')}>
        <Facts of={[[t('common.language'), <LocaleSwitch key="language" />], [t('theme.label'), <ThemeSwitch key="theme" />]]} />
        <p className="text-muted-foreground">{t('profile.thisBrowser')}</p>
      </Section>
    </div>
  );
}
