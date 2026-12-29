'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { LocaleSwitch } from '@/common/components/preferences/LocaleSwitch';
import { Section } from '@/common/components/record/Section';
import { ThemeSwitch } from '@/common/components/preferences/ThemeSwitch';
import { useAnimations } from '@/common/components/preferences/useAnimations';
import { Switch } from '@/common/ui/switch';
import { useAppContext, useKeepAnimations } from '../../hooks';

/** Who is signed in, and how the application looks to them. An administrator changes the facts, not the user. */
export function Profile() {
  const t = useTranslations();
  const user = useAppContext({ refetchOnMount: false }).data?.data;
  const [moving, chooseMoving] = useAnimations({ on: user?.animations ?? true, keep: useKeepAnimations() });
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
        <DetailList items={[
          { label: t('common.language'), value: <LocaleSwitch /> },
          { label: t('theme.label'), value: <ThemeSwitch /> },
          { label: t('common.animations'), value: <Switch data-testid="animations" aria-label={t('common.animations')} checked={moving} onCheckedChange={chooseMoving} /> },
        ]} />
        <p className="text-muted-foreground">{t('profile.whereKept')}</p>
      </Section>
    </div>
  );
}
