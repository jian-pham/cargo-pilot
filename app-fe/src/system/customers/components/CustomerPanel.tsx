'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { RecordPanel, waiting } from '@/common/components/record/RecordPanel';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { NotLoaded } from '../../shell/Failures';
import { StateLabel } from '../../shell/StateLabel';
import { useCustomer } from '../hooks';
import { CustomerStateButton } from './CustomerStateButton';
import { CustomerTenants } from './CustomerTenants';

/** To read, and for what is not a value of the record. Its values are changed in the cells of the list. */
export function CustomerPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('customers');
  const tenants = useTranslations('system')('tenants');
  const { data, error, refetch } = useCustomer(panel.id);
  const customer = data?.data;
  if (!customer) return <RecordPanel panel={panel} title={t('one')} views={error ? [] : waiting({ tenants })}><NotLoaded error={error} onRetry={refetch} /></RecordPanel>;
  return (
    <RecordPanel panel={panel} title={customer.code} failure={error} note={customer.name} status={<StateLabel state={customer.state} />}
      views={[{ key: 'tenants', name: tenants, content: <CustomerTenants customer={customer.code} /> }]}>
      <DetailList items={[
        { label: t('contact'), value: customer.contact },
        { label: t('tenants'), value: customer.tenants },
      ]} />
      <CustomerStateButton customer={customer} />
    </RecordPanel>
  );
}
