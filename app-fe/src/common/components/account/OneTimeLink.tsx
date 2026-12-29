'use client';
import { CheckIcon, CopyIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { type Moment, showMoment } from '@/common/api/moment';
import { Button } from '@/common/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/common/ui/card';
import { Input } from '@/common/ui/input';

export type MadeLink = { link: string; expiresAt: Moment };

/** A link that lets `name` choose a password. The backend gives it once, so it is only here until the box is closed. */
export function OneTimeLink({ made, name, onClose }: { made: MadeLink; name: string; onClose: () => void }) {
  const t = useTranslations('link');
  const common = useTranslations('common');
  const box = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState<string | null>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(made.link);
      setCopied(made.link);
    } catch {
      // The browser refuses outside https: the text is selected, ready for Ctrl+C.
      box.current?.select();
    }
  }
  const done = copied === made.link;
  return (
    <Card role="status" data-testid="one-time-link">
      <CardHeader>
        <CardTitle>{t('title', { name })}</CardTitle>
        <CardDescription>{t('text', { until: showMoment(made.expiresAt) })}</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" data-testid="action-close" aria-label={common('close')} onClick={onClose}><XIcon aria-hidden /></Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex max-w-2xl gap-2">
        <Input ref={box} readOnly data-testid="link" value={made.link} aria-label={t('link')} onFocus={(e) => e.target.select()} />
        <Button data-testid="action-copy" onClick={copy}>{done ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}{t(done ? 'copied' : 'copy')}</Button>
      </CardContent>
    </Card>
  );
}
