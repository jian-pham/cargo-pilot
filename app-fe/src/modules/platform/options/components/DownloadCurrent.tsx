'use client';
import { DownloadIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { traceOf } from '@/common/api/http';
import { Button } from '@/common/ui/button';
import { toast } from '@/common/ui/sonner';
import { save } from '../file';
import { useExportOptions } from '../hooks';

/** Downloads the options of today as a file. */
export function DownloadCurrent({ label, testId, variant = 'outline' }: { label: string; testId: string; variant?: 'outline' | 'link' }) {
  const errorText = useErrorText();
  const traceId = useTranslations('failures')('traceId');
  const { mutate, isPending } = useExportOptions();
  return (
    <Button variant={variant} data-testid={testId} disabled={isPending}
      onClick={() => mutate(undefined, { onSuccess: save, onError: (error) => {
        const trace = traceOf(error);
        toast.error(errorText.message(error), { description: trace && `${traceId}: ${trace}` });
      } })}><DownloadIcon aria-hidden />{label}</Button>
  );
}
