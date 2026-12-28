'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ApiFailure, statusOf, toneOf } from '@/common/api/http';
import { Button } from '@/common/ui/button';
import { ConfirmDialog } from './ConfirmDialog';
import { Notice } from './Notice';

type Props = {
  error: unknown;
  /** What goes, when that is not everything that was typed. */
  text?: string;
  /** Fields that the form does not draw. What was refused about one of them stands here. */
  notDrawn?: { name: string; label: string }[];
  onReload: () => void;
};

/** Why a save was refused. When somebody else was faster, it offers their version, and asks first: what was typed goes. */
export function SaveFailure({ error, text, notDrawn = [], onReload }: Props) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const [asking, setAsking] = useState(false);
  const stale = error instanceof ApiFailure && error.error.code === 'staleVersion';
  const status = statusOf(error);
  const refused = notDrawn.map((field) => ({ ...field, why: errorText.field(error, field.name) })).filter(({ why }) => why);
  return (
    <>
      <Notice tone={toneOf(status)} status={status} action={stale && <Button variant="outline" size="xs" data-testid="action-reload" onClick={() => setAsking(true)}>{t('loadNewVersion')}</Button>}>
        {errorText.message(error)}
        {refused.map(({ name, label, why }) => <span key={name} className="block">{label}: {why}</span>)}
      </Notice>
      <ConfirmDialog open={asking} title={t('loadNewVersionTitle')} text={text ?? t('loadNewVersionText')} action={t('loadNewVersion')}
        onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); onReload(); }} />
    </>
  );
}
