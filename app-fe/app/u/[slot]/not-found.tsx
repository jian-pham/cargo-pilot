import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/Notice';

export default function NotFound() {
  return <div className="p-6"><Notice tone="error">{useTranslations('shell')('notFound')}</Notice></div>;
}
