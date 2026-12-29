'use client';
import { KeyboardIcon, RotateCcwIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { Badge } from '@/common/ui/badge';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';
import { type Action, ACTIONS, type OwnKeys } from './actions';
import { showKeys } from './keys';
import { TakenKeys } from './TakenKeys';
import { useKeyChoice } from './useKeyChoice';

type Props = { own: OwnKeys; keep: { mutate: (own: OwnKeys) => void; error: unknown }; actions: readonly Action[] };

/** All shortcuts of this site, to find and to change. */
export function ShortcutSettings({ own, keep, actions }: Props) {
  const t = useTranslations('shortcuts');
  const [text, setText] = useState('');
  const [byKeys, setByKeys] = useState<string | null>(null);
  const { asking, refused, question, inForce, ask, give, take, leave, resetAll } = useKeyChoice({ own, save: (next) => keep.mutate(next), actions, onSearch: setByKeys });
  const name = (action: Action) => t(`actions.${action}`);
  const isOwn = (action: Action) => inForce[action] !== ACTIONS[action].keys;
  const wanted = text.trim().toLocaleLowerCase();
  const rows = actions.filter((action) => name(action).toLocaleLowerCase().includes(wanted) && (byKeys === null || inForce[action] === byKeys));

  return (
    <>
      <p className="text-muted-foreground">{t('change')}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Input type="search" data-testid="shortcut-search" maxLength={100} value={text} onChange={(e) => setText(e.target.value)}
          aria-label={t('searchName')} placeholder={t('searchName')} className="w-56 flex-1" />
        <Button variant="outline" data-testid="action-search-keys" aria-pressed={byKeys !== null} onClick={() => ask('search')}>
          <KeyboardIcon aria-hidden />{asking === 'search' ? t('press') : byKeys ? showKeys(byKeys) : t('searchKeys')}
        </Button>
        {byKeys !== null && <Button variant="ghost" size="icon" data-testid="action-clear-keys" aria-label={t('clearKeys')} onClick={() => setByKeys(null)}><XIcon aria-hidden /></Button>}
        <Button variant="outline" data-testid="action-reset-all" disabled={Object.keys(own).length === 0} onClick={resetAll}>
          <RotateCcwIcon aria-hidden />{t('resetAll')}
        </Button>
      </div>
      {keep.error != null && <FailureNotice error={keep.error} before={t('notKept')} />}
      {refused && <Notice tone="warning">{t('refused', { keys: showKeys(refused) })}</Notice>}
      {asking !== null && !refused && <p role="status">{asking === 'search' ? t('askSearch') : t('ask', { name: name(asking) })}</p>}
      {question && <TakenKeys question={question} onTake={() => take(question)} onLeave={leave} />}
      <CargoListGrid<Action> rowKey={(action) => action} empty={t('none')} onOpen={ask}
        query={{ data: { data: rows, meta: null }, error: null, isPlaceholderData: false, refetch: () => {} }}
        columns={[
          { key: 'name', header: t('does'), cell: name },
          { key: 'where', header: t('where'), cell: (action) => t(ACTIONS[action].where), width: 130 },
          { key: 'keys', header: t('keys'), width: 170, cell: (action) => (
            <Button variant="ghost" size="xs" data-testid={`keys-${action}`} aria-label={t('changeOf', { name: name(action) })} onClick={() => ask(action)} className="
              -ml-2 text-sm font-normal
            ">
              {asking === action ? t('press') : inForce[action] === null ? '–' : showKeys(inForce[action])}
            </Button>
          ) },
          { key: 'own', header: t('own'), width: 110, cell: (action) => isOwn(action) && (
            <span className="flex items-center gap-1">
              <Badge variant="secondary">{t('mine')}</Badge>
              <Button variant="ghost" size="icon-xs" data-testid={`reset-${action}`} aria-label={t('resetOf', { name: name(action) })} onClick={() => give(action, ACTIONS[action].keys)}>
                <RotateCcwIcon aria-hidden />
              </Button>
            </span>
          ) },
        ]} />
    </>
  );
}
