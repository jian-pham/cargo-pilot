'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ApiFailure, statusOf, toneOf, traceOf } from '@/common/api/failure';
import { RefusalContext } from '@/common/form/context';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import { ConfirmDialog } from './ConfirmDialog';
import { Notice } from './Notice';

type NoticeProps = {
  error: unknown;
  /** What was not done, where the message alone would not say it. */
  before?: string;
  action?: ReactNode; className?: string; children?: ReactNode;
};

/** One line with why something was refused, its status, and what finds it in the log. */
export function FailureNotice({ error, before, action, className, children }: NoticeProps) {
  const traceId = useTranslations('failures')('traceId');
  const message = useErrorText().message(error);
  const status = statusOf(error);
  const trace = traceOf(error);
  return (
    <Notice tone={toneOf(status)} status={status} action={action} className={className}>
      {before && `${before} `}{message}
      {children}
      {trace && <span data-testid="trace-id" className="block text-xs break-all select-all">{traceId}: {trace}</span>}
    </Notice>
  );
}

/** Below one input that is saved by itself: what is wrong with its value, or else why it could not be saved. */
export function ValueFailure({ id, error }: { id: string; error: unknown }) {
  const wrong = useErrorText().field(error, 'value');
  return wrong ? <FieldError id={id}>{wrong}</FieldError> : <div id={id}><FailureNotice error={error} /></div>;
}

type Props = {
  error: unknown;
  /** What goes, when that is not everything that was typed. */
  text?: string;
  /** Fields that the form does not draw. What was refused about one of them stands here. */
  notDrawn?: { name: string; label: string }[];
  /** Starts over from what the backend holds now. Left out for what has no older version, such as a new record. */
  onReload?: () => void;
  /** Draws the form by the settings that count now, and keeps what was typed. Only a `ScreenGate` has one. */
  onSettings?: () => void;
};

/** Why a save was refused. When somebody else was faster, it offers their version, and asks first: what was typed goes. */
export function SaveFailure({ error, text, notDrawn = [], onReload, onSettings }: Props) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const [asking, setAsking] = useState(false);
  const code = error instanceof ApiFailure ? error.error.code : null;
  const action = onReload && code === 'staleVersion' ? <Button variant="outline" size="xs" data-testid="action-reload" onClick={() => setAsking(true)}>{t('loadNewVersion')}</Button>
    : onSettings && (code === 'settingsChanged' || code === 'settingsMissing') ? <Button variant="outline" size="xs" data-testid="action-load-settings" onClick={onSettings}>{t('loadNewSettings')}</Button> : undefined;
  const refused = notDrawn.map((field) => ({ ...field, why: errorText.field(error, field.name) })).filter(({ why }) => why);
  // Whoever saves a long form with the keyboard may be far from its end. A table goes to the cell that was refused.
  const inForm = useContext(RefusalContext) != null;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (inForm) box.current?.scrollIntoView({ block: 'nearest' }); }, [inForm, error]);
  return (
    <>
      <div ref={box}>
        <FailureNotice error={error} action={action}>
          {refused.map(({ name, label, why }) => <span key={name} className="block">{label}: {why}</span>)}
        </FailureNotice>
      </div>
      {onReload && <ConfirmDialog open={asking} title={t('loadNewVersionTitle')} text={text ?? t('loadNewVersionText')} action={t('loadNewVersion')}
        onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); onReload(); }} />}
    </>
  );
}
