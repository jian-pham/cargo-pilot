'use client';
import { SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef } from 'react';
import { useSetup } from '@/common/settings/setup';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';

/** The search box above a list, with its filters and buttons. None of them while the list is set up. `label` says what to type when it is not a free search. It follows `q` when that changes (Back, a typed link), and is otherwise the user's own. */
export function SearchForm({ q, label, onSearch, children }: { q: string; label?: string; onSearch: (q: string) => void; children?: ReactNode }) {
  const t = useTranslations('common');
  const setup = useSetup();
  const box = useRef<HTMLInputElement>(null);
  const shown = useRef(q);
  useEffect(() => {
    if (shown.current === q) return;
    shown.current = q;
    if (box.current) box.current.value = q;
  }, [q]);
  if (setup) return null;
  return (
    <form role="search" className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); onSearch(box.current?.value ?? ''); }}>
      {/* Together, so that the button never stands alone below the box. */}
      <div className="flex max-w-full gap-2">
      <Input ref={box} data-testid="search" name="q" type="search" maxLength={100} defaultValue={q} aria-label={label ?? t('search')} placeholder={label ?? t('search')} className="
        w-72 min-w-0
      " />
      <Button type="submit" variant="outline"><SearchIcon aria-hidden />{t('search')}</Button>
      </div>
      {children && <div className="ml-auto flex flex-wrap gap-2">{children}</div>}
    </form>
  );
}
