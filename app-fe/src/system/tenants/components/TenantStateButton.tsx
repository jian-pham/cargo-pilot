'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { Button } from '@/common/ui/button';
import type { Tenant } from '../types';

/** Activates a tenant, or suspends it after a question. */
export function TenantStateButton({ tenant, busy, change }: { tenant: Tenant; busy: boolean; change: (action: 'activate' | 'suspend') => void }) {
  const t = useTranslations('tenants');
  const [asking, setAsking] = useState(false);
  if (tenant.state !== 'ACTIVE') return <Button variant="outline" data-testid="action-activate" disabled={busy} onClick={() => change('activate')}>{t(busy ? 'activating' : 'activate')}</Button>;
  return (
    <>
      <Button variant="outline" data-testid="action-suspend" disabled={busy} onClick={() => setAsking(true)}>{t('suspend')}</Button>
      <ConfirmDialog open={asking} title={t('suspendTitle')} text={t('suspendText', { name: tenant.name })} action={t('suspend')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); change('suspend'); }} />
    </>
  );
}
