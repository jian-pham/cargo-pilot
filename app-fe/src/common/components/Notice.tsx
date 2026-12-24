import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert, AlertAction, AlertTitle } from '@/common/ui/alert';

const TONES = {
  error: { icon: CircleAlertIcon, role: 'alert', look: 'border-transparent bg-destructive-subtle text-destructive' },
  warning: { icon: TriangleAlertIcon, role: 'alert', look: 'border-transparent bg-warning-subtle text-warning' },
  success: { icon: CircleCheckIcon, role: 'status', look: 'border-transparent bg-success-subtle text-success' },
  info: { icon: InfoIcon, role: undefined, look: 'border-transparent bg-info-subtle text-info' },
} as const;

type Props = { tone: keyof typeof TONES; status?: number | null; action?: ReactNode; className?: string; children: ReactNode };

/** A message on the screen. An error or a warning interrupts a screen reader, a success waits for it to finish. `status` is the code of a refusal. */
export function Notice({ tone, status, action, className, children }: Props) {
  const { icon: Icon, role, look } = TONES[tone];
  return (
    <Alert role={role} className={`${look} ${className ?? ''}`}>
      <Icon aria-hidden />
      <AlertTitle className="font-normal">{status != null && <strong data-testid="status-code" className="mr-2 font-semibold tabular-nums">{status}</strong>}{children}</AlertTitle>
      {action && <AlertAction className="top-1 right-1">{action}</AlertAction>}
    </Alert>
  );
}
