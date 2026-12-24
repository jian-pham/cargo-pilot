'use client';
import { KeyboardIcon, RotateCcwIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { Notice } from '@/common/components/Notice';
import { Badge } from '@/common/ui/badge';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';
import { type Action, ACTIONS, isAllowed, keysInForce, type OwnKeys, usersOf, withKeys } from './actions';
import { pressed, showKeys } from './registry';

/** Hears every key before the page and the dialog do, until it is taken away. */
function useNextKeys(on: boolean, onKeys: (keys: string) => void, onStop: () => void) {
  const latest = useRef({ onKeys, onStop });
  useEffect(() => { latest.current = { onKeys, onStop }; });
  useEffect(() => {
    if (!on) return;
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      const keys = pressed(event);
      if (keys === 'escape') latest.current.onStop();
      else if (keys) latest.current.onKeys(keys);
    };
    const onPointer = () => latest.current.onStop();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointer, true);
    };
  }, [on]);
}

type Props = { own: OwnKeys; keep: { mutate: (own: OwnKeys) => void; error: unknown }; actions: readonly Action[] };
type Question = { action: Action; keys: string; taken: Action[] };

/** All shortcuts of this site, to find and to change. */
export function ShortcutSettings({ own, keep, actions }: Props) {
  const t = useTranslations('shortcuts');
  const errorText = useErrorText();
  const [text, setText] = useState('');
  const [byKeys, setByKeys] = useState<string | null>(null);
  /** Whose keys are being asked for: those of an action, or those to search by. */
  const [asking, setAsking] = useState<Action | 'search' | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const inForce = keysInForce(own);
  const name = (action: Action) => t(`actions.${action}`);

  function ask(who: Action | 'search') {
    setAsking(who);
    setRefused(null);
    setQuestion(null);
  }
  /** Keys that others have are taken from them only after the user said so. */
  function give(action: Action, keys: string | null) {
    const taken = keys === null ? [] : usersOf(keys, action, inForce, actions);
    setAsking(null);
    setRefused(null);
    if (keys !== null && taken.length) setQuestion({ action, keys, taken });
    else {
      setQuestion(null);
      if (keys !== inForce[action]) keep.mutate(withKeys(own, action, keys, []));
    }
  }
  useNextKeys(asking !== null, (keys) => {
    if (asking === 'search') {
      setByKeys(keys);
      setAsking(null);
    } else if (keys === 'delete') give(asking!, null);
    else if (isAllowed(keys)) give(asking!, keys);
    else setRefused(keys);
  }, () => { setAsking(null); setRefused(null); });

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
        <Button variant="outline" data-testid="action-reset-all" disabled={Object.keys(own).length === 0} onClick={() => { setQuestion(null); keep.mutate({}); }}>
          <RotateCcwIcon aria-hidden />{t('resetAll')}
        </Button>
      </div>
      {keep.error != null && <Notice tone="error">{t('notKept')} {errorText.message(keep.error)}</Notice>}
      {refused && <Notice tone="warning">{t('refused', { keys: showKeys(refused) })}</Notice>}
      {asking !== null && !refused && <p role="status">{asking === 'search' ? t('askSearch') : t('ask', { name: name(asking) })}</p>}
      {question && (
        <div role="alert" data-testid="shortcut-question" className="
          flex flex-wrap items-center gap-2 rounded-lg bg-warning-subtle px-3 py-2 text-warning
        ">
          <span className="min-w-0 flex-1">{t('taken', { keys: showKeys(question.keys), other: question.taken.map(name).join(', '), name: name(question.action) })}</span>
          <Button size="xs" autoFocus data-testid="action-take-keys" onClick={() => { keep.mutate(withKeys(own, question.action, question.keys, question.taken)); setQuestion(null); }}>{t('take')}</Button>
          <Button size="xs" variant="outline" data-testid="action-leave-keys" onClick={() => setQuestion(null)}>{t('leave')}</Button>
        </div>
      )}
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
