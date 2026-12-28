'use client';
import { SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useState } from 'react';
import { useNavigate } from '@/common/navigation/links';
import { openTarget, useTabs } from '@/common/navigation/tabs';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/common/ui/input-group';
import type { Program } from '@/modules/platform/types';
import { buildTree, searchPrograms } from './menu-tree';
import { MenuSection } from './MenuSection';

/** The arrows go from the search box through the screens and back. */
function moveFocus(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('input, a')];
  stops[stops.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
}

/** `area` is the one to show; null shows all. A search always looks in all. */
export function MenuPanel({ programs, current, here, area: wanted, onDone }: { programs: Program[]; current?: Program; here: string; area: string | null; onDone: () => void }) {
  const t = useTranslations();
  const nav = useNavigate();
  const { tabs } = useTabs();
  const [text, setText] = useState('');
  const searching = text.trim() !== '';
  const found = searchPrograms(programs, text);
  const areas = buildTree(found).filter((area) => searching || wanted === null || wanted === area.code);
  const target = (code: string) => openTarget(tabs, code, here);

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={moveFocus}>
      <div className="border-b border-border p-2">
        <InputGroup>
          <InputGroupAddon><SearchIcon aria-hidden /></InputGroupAddon>
          <InputGroupInput type="search" autoFocus maxLength={100} data-testid="menu-search" aria-label={t('shell.searchMenu')} placeholder={t('shell.searchMenu')}
            value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !searching || !found[0]) return;
              nav.push(target(found[0].code));
              onDone();
            }} />
        </InputGroup>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {areas.map((area) => (
          <MenuSection key={area.code} area={area} named={searching || wanted === null} current={current} target={target} onDone={onDone} />
        ))}
        {areas.length === 0 && <p role="status" className="p-4 text-muted-foreground">{t('common.nothingFound')}</p>}
      </div>
    </div>
  );
}
