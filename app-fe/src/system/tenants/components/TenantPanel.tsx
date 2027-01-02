'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { type MadeLink, OneTimeLink } from '@/common/components/account/OneTimeLink';
import { RecordPanel, waiting } from '@/common/components/record/RecordPanel';
import { useEditing } from '@/common/form/useEditing';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { NotLoaded } from '../../shell/Failures';
import { StateLabel } from '../../shell/StateLabel';
import { useTenant, useTenantLogic } from '../hooks';
import { ConnectionPart } from './ConnectionPart';
import { FirstAdministratorForm } from './FirstAdministratorForm';
import { LogicPart } from './LogicPart';
import { SubscriptionsPart } from './SubscriptionsPart';
import { TenantFacts } from './TenantFacts';
import { TenantForm } from './TenantForm';

/** A tenant that exists. A new one has too many fields for a panel, so it is made on a page of its own. One form is open at a time, so Ctrl+S has one meaning. */
export function TenantPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const { data, error, refetch } = useTenant(panel.id);
  const details = useEditing(refetch);
  const connection = useEditing(refetch);
  const subscription = useEditing(refetch);
  const administrator = useEditing(refetch);
  const logicQuery = useTenantLogic(panel.id, panel.view === 'logic');
  const logic = useEditing(logicQuery.refetch);
  const [link, setLink] = useState<{ made: MadeLink; name: string } | null>(null);
  const busy = [details, connection, subscription, logic, administrator].some(({ editing }) => editing);
  const tenant = data?.data;
  if (!tenant) return <RecordPanel panel={panel} title={panel.id} views={error ? [] : waiting({ connection: t('connection'), subscriptions: t('subscriptions'), logic: t('logic') })}><NotLoaded error={error} onRetry={refetch} /></RecordPanel>;
  return (
    <RecordPanel panel={panel} title={tenant.code} failure={error} note={tenant.name} status={<StateLabel state={tenant.state} />} onEdit={busy ? undefined : details.edit} views={[
      { key: 'connection', name: t('connection'), keep: connection.editing, content: <ConnectionPart tenant={tenant} form={connection} busy={busy} /> },
      { key: 'subscriptions', name: t('subscriptions'), keep: subscription.editing, content: <SubscriptionsPart tenant={tenant} form={subscription} busy={busy} /> },
      { key: 'logic', name: t('logic'), keep: logic.editing, content: <LogicPart query={logicQuery} form={logic} busy={busy} /> },
    ]}>
      {link && <OneTimeLink {...link} onClose={() => setLink(null)} />}
      {details.editing && <TenantForm key={details.round} tenant={tenant} onReload={details.reload} onCancel={details.cancel} onSaved={details.done} />}
      {administrator.editing && (
        <FirstAdministratorForm key={administrator.round} code={tenant.code} onReload={administrator.reload} onCancel={administrator.cancel}
          onMade={(made, name) => { setLink({ made, name }); administrator.done(); }} />
      )}
      {!details.editing && !administrator.editing && (
        <>
          {details.saved && <Notice tone="success">{common('saved')}</Notice>}
          <TenantFacts tenant={tenant} busy={busy} onFirstAdministrator={() => { setLink(null); administrator.edit(); }} />
        </>
      )}
    </RecordPanel>
  );
}
