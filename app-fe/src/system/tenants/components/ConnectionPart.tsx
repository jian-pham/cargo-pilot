'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { Notice } from '@/common/components/feedback/Notice';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import type { useEditing } from '@/common/form/useEditing';
import { Button } from '@/common/ui/button';
import type { Tenant } from '../types';
import { ConnectionForm } from './ConnectionForm';

type Props = { tenant: Tenant; form: ReturnType<typeof useEditing>; busy: boolean };

export function ConnectionPart({ tenant, form, busy }: Props) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const { connection } = tenant;
  if (form.editing) return <ConnectionForm key={form.round} tenant={tenant} onReload={form.reload} onCancel={form.cancel} onSaved={form.done} />;
  return (
    <>
      {form.saved && <Notice tone="success">{common('saved')}</Notice>}
      <DetailList items={[
        { label: t('host'), value: `${connection.host}:${connection.port}` },
        { label: t('databaseName'), value: connection.databaseName },
        { label: t('username'), value: connection.username },
        { label: t('poolSize'), value: connection.poolSize },
      ]} />
      <PanelButtons><Button data-testid="action-change-connection" disabled={busy} onClick={form.edit}>{t('changeConnection')}</Button></PanelButtons>
    </>
  );
}
