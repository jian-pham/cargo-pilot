import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert, AlertAction, AlertTitle } from '@/common/ui/alert';

const TONES = {
  error: { icon: CircleAlertIcon, role: 'alert', look: 'border-transparent bg-destructive-subtle text-destructive' },
  success: { icon: CircleCheckIcon, role: 'status', look: 'border-transparent bg-success-subtle text-success' },
  info: { icon: InfoIcon, role: undefined, look: 'border-transparent bg-info-subtle text-info' },
} as const;

/** A message on the screen. An error interrupts a screen reader, a success waits for it to finish. */
export function Notice({ tone, action, className, children }: { tone: keyof typeof TONES; action?: ReactNode; className?: string; children: ReactNode }) {
  const { icon: Icon, role, look } = TONES[tone];
  return (
    <Alert role={role} className={`${look} ${className ?? ''}`}>
      <Icon aria-hidden />
      <AlertTitle className="font-normal">{children}</AlertTitle>
      {action && <AlertAction className="top-1 right-1">{action}</AlertAction>}
    </Alert>
  );
}
