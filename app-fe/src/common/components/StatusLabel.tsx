import type { ReactNode } from 'react';
import { Badge } from '@/common/ui/badge';

const TONES = {
  neutral: 'bg-muted text-muted-foreground',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  destructive: 'bg-destructive-subtle text-destructive',
  info: 'bg-info-subtle text-info',
};

/** The state of a record in a word or two. The text carries the meaning; the colour only helps to scan. */
export function StatusLabel({ tone = 'neutral', children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <Badge className={`rounded-sm px-1.5 ${TONES[tone]}`}>{children}</Badge>;
}
