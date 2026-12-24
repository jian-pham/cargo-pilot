'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ApiFailure, statusOf, toneOf } from '@/common/api/http';
import { Button } from '@/common/ui/button';
import { ConfirmDialog } from './ConfirmDialog';
import { Notice } from './Notice';

/** Why a save was refused. When somebody else was faster, it offers their version, and asks first: what was typed goes. */
export function SaveFailure({ error, text, onReload }: { error: unknown; /** What goes, when that is not everything that was typed. */ text?: string; onReload: () => void }) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const [asking, setAsking] = useState(false);
  const stale = error instanceof ApiFailure && error.error.code === 'staleVersion';
  const status = statusOf(error);
  return (
    <>
      <Notice tone={toneOf(status)} status={status} action={stale && <Button variant="outline" size="xs" data-testid="action-reload" onClick={() => setAsking(true)}>{t('loadNewVersion')}</Button>}>
        {errorText.message(error)}
      </Notice>
      <ConfirmDialog open={asking} title={t('loadNewVersionTitle')} text={text ?? t('loadNewVersionText')} action={t('loadNewVersion')}
        onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); onReload(); }} />
    </>
  );
}
