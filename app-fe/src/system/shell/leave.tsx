'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { type ComponentProps, createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { anyUnsaved, useUnsaved } from '@/common/navigation/unsaved';
import { useSystemRouter } from './navigation';

type Leave = { leave: (go: () => void) => void };
const LeaveContext = createContext<Leave>({ leave: (go) => go() });

/** `leave(go)` does `go`, after a question when something on the page is not saved. */
export const useLeave = () => useContext(LeaveContext);

export function LeaveProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('common');
  const [pending, setPending] = useState<{ go: () => void } | null>(null);
  const value = useMemo<Leave>(() => ({ leave: (go) => (anyUnsaved() ? setPending({ go }) : go()) }), []);
  return (
    <LeaveContext value={value}>
      {children}
      <ConfirmDialog open={pending !== null} title={t('leaveTitle')} text={t('leaveText')} action={t('leave')} onCancel={() => setPending(null)}
        onConfirm={() => {
          useUnsaved.setState({ forms: {} });
          setPending(null);
          pending?.go();
        }} />
    </LeaveContext>
  );
}

/** Every link between the system pages. `href` is a target such as packages?open=5. It asks first when text on the page would be lost. */
export function PageLink({ href, ...props }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const { leave } = useLeave();
  const router = useSystemRouter();
  return <Link href={router.href(href)} onNavigate={(e) => { if (anyUnsaved()) { e.preventDefault(); leave(() => router.push(href)); } }} {...props} />;
}
