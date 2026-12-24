'use client';
import { UploadIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ChangeEvent, useRef, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ApiFailure, statusOf, toneOf } from '@/common/api/http';
import { Notice } from '@/common/components/Notice';
import { Button } from '@/common/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/common/ui/dialog';
import { Input } from '@/common/ui/input';
import { toast } from '@/common/ui/sonner';
import { Differences } from './Differences';
import { read } from './file';
import { useCompareFile, useLoadFile } from './hooks';

/** Why a file was refused, with each option that is wrong. */
function Refused({ error }: { error: unknown }) {
  const errorText = useErrorText();
  const fields = error instanceof ApiFailure ? error.error.fields : [];
  return (
    <Notice tone={toneOf(statusOf(error))} status={statusOf(error)}>
      {errorText.message(error)}
      {fields.length > 0 && <ul className="mt-1 list-disc pl-5">{fields.map(({ name, message }) => <li key={name} className="
        wrap-break-word
      ">{name.replace(/^(file\.)?sections\./, '')}: {message}</li>)}</ul>}
    </Notice>
  );
}

/** Chooses a file, shows what it would change, and changes it only after that. */
export function LoadFile() {
  const t = useTranslations('option');
  const common = useTranslations('common');
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState<string | null>(null);
  const [unreadable, setUnreadable] = useState(false);
  const compare = useCompareFile();
  const load = useLoadFile();
  const { data } = compare;

  async function choose({ target }: ChangeEvent<HTMLInputElement>) {
    const chosen = target.files?.[0];
    // So that the same file can be chosen again after it was corrected.
    const content = chosen && await read(chosen);
    target.value = '';
    if (!chosen) return;
    compare.reset();
    load.reset();
    setName(chosen.name);
    setUnreadable(!content);
    if (content) compare.mutate(content);
  }

  const close = () => setName(null);
  const confirm = () => data && load.mutate({ file: data.file, version: data.compared.version }, {
    onSuccess: () => { toast.success(t('loaded')); close(); },
    // Another change came in between: the user looks at the new differences first.
    onError: (error) => { if (statusOf(error) === 409) compare.mutate(data.file); },
  });

  return (
    <>
      <Input ref={input} type="file" accept=".json,application/json" hidden data-testid="option-file" aria-label={t('load')} onChange={(event) => void choose(event)} />
      <Button variant="outline" data-testid="action-load-file" onClick={() => input.current?.click()}><UploadIcon aria-hidden />{t('load')}</Button>
      <Dialog open={name !== null} onOpenChange={(next) => { if (!next) close(); }}>
        <DialogContent className="max-h-[80%] overflow-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>{t('load')}</DialogTitle><DialogDescription>{name}</DialogDescription></DialogHeader>
          {unreadable && <Notice tone="error">{t('unreadable')}</Notice>}
          {compare.isPending && <p className="text-muted-foreground" role="status">{common('loading')}</p>}
          {compare.isError && <Refused error={compare.error} />}
          {load.isError && <Refused error={load.error} />}
          {data && <Differences compared={data.compared} />}
          <DialogFooter>
            <Button variant="outline" data-testid="action-cancel" onClick={close}>{common('cancel')}</Button>
            {data && data.compared.differences.length > 0 && <Button data-testid="action-confirm-load" disabled={load.isPending} onClick={confirm}>{t('apply')}</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
