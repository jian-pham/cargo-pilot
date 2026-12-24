'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { formatSystem, parseLanguage, parseOpen, withOpen } from '@/common/navigation/address';
import { usePanel } from '@/common/navigation/useRecordPanel';

/** Inside system administration a target is `{page}?{search}`, such as packages?open=5. The rest of the address is added here only. */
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

/** The record that is open over the list of `page` (ADR 0026). `form` is what names a record, when that is not its number. */
export function useSystemPanel(page: string, form?: RegExp) {
  const { href } = useSystemRouter();
  const search = useSearchParams().toString();
  return usePanel((id) => href(page + withOpen(search, id)), parseOpen(search, form));
}
