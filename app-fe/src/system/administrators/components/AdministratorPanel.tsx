'use client';
import { KeyRoundIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { type MadeLink, OneTimeLink } from '@/common/components/OneTimeLink';
import { PanelButtons } from '@/common/components/PanelButtons';
import { RecordPanel } from '@/common/components/RecordPanel';
import { FailureNotice } from '@/common/components/SaveFailure';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { PageFailure } from '../../shell/Failures';
import { ActiveLabel } from './ActiveLabel';
import { useAdministrator, useOwnLoginId, usePasswordLink } from '../hooks';

export type LinkFor = { id: number; name: string; made: MadeLink; /** Their panel has shown it. */ seen?: true };

/** To read, and to make a link. The values are changed in the cells of the list. `link` was made here for somebody. It is kept by the list, which forgets it when another record is opened. */
export function AdministratorPanel({ panel, link, onLink }: { panel: PanelState; link: LinkFor | null; onLink: (link: LinkFor | null) => void }) {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  const { data, error, refetch } = useAdministrator(panel.id);
  const [asking, setAsking] = useState(false);
  const newLink = usePasswordLink();
  const own = useOwnLoginId();
  const administrator = data?.data;
  if (!administrator) return <RecordPanel panel={panel} title={t('one')}>{error ? <PageFailure error={error} onRetry={refetch} /> : <Loading />}</RecordPanel>;
  const ownLink = link?.id === administrator.id ? { made: link.made, name: link.name } : null;
  const makeLink = () => {
    setAsking(false);
    newLink.mutate(administrator, { onSuccess: ({ data: made }) => onLink({ id: administrator.id, made, name: administrator.displayName }) });
  };
  return (
    <RecordPanel panel={panel} title={administrator.loginId} failure={error} note={administrator.displayName} status={<ActiveLabel active={administrator.active} />}>
      {ownLink && <OneTimeLink {...ownLink} onClose={() => onLink(null)} />}
      {newLink.isError && <FailureNotice error={newLink.error} />}
      <DetailList items={[{ label: system('displayName'), value: administrator.displayName }]} />
      <PanelButtons>
        <Button variant="outline" data-testid="action-password-link" disabled={newLink.isPending} onClick={() => setAsking(true)}><KeyRoundIcon aria-hidden />{t('newLink')}</Button>
      </PanelButtons>
      <ConfirmDialog open={asking} title={t('linkTitle', { name: administrator.displayName })} text={t(administrator.loginId === own ? 'ownLinkText' : 'linkText')}
        action={t('makeLink')} onCancel={() => setAsking(false)} onConfirm={makeLink} />
    </RecordPanel>
  );
}
