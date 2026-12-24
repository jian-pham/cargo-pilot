'use client';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { formatSystem, parseLanguage } from '@/common/navigation/address';

/** Inside system administration a target is `{page}?{search}`, such as packages/5. The rest of the address is added here only. */
export function useSystemRouter() {
  const router = useRouter();
  const language = parseLanguage(useLocale());
  const href = (target: string) => formatSystem({ language, page: target });
  return {
    href,
    push: (target: string) => router.push(href(target)),
    replace: (target: string) => router.replace(href(target)),
  };
}
