import { useTranslations } from 'next-intl';

export default function NotFound() {
  return <p role="alert" className="p-6">{useTranslations('system')('notFound')}</p>;
}
