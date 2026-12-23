import { useTranslations } from 'next-intl';

export function HomeScreen({ name }: { name: string }) {
  const t = useTranslations('shell');
  return (
    <>
      <h1 className="text-xl font-semibold">{t('welcome', { name })}</h1>
      <p className="mt-2 text-muted">{t('pickScreen')}</p>
    </>
  );
}
