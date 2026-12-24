'use client';
import { KeyRoundIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { type MadeLink, OneTimeLink } from '@/common/components/OneTimeLink';
import { PanelButtons } from '@/common/components/PanelButtons';
import { RecordPanel } from '@/common/components/RecordPanel';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { PageFailure } from '../shell/Failures';
import { useEditing } from '@/common/form/useEditing';
import { ActiveLabel } from './ActiveLabel';
import { AdministratorForm } from './AdministratorForm';
import { useAdministrator, useOwnLoginId, usePasswordLink } from './hooks';

export function AdministratorPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, refetch } = useAdministrator(panel.id);
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const [link, setLink] = useState<{ made: MadeLink; name: string } | null>(null);
  const [asking, setAsking] = useState(false);
  const newLink = usePasswordLink();
  const own = useOwnLoginId();
  if (panel.id === 'new') {
    return (
      <RecordPanel panel={panel} title={t('new')}>
        <AdministratorForm administrator={null} onReload={() => {}} onSaved={({ id, displayName }, made) => {
          if (made) setLink({ made, name: displayName });
          panel.saved(id);
          done();
        }} />
      </RecordPanel>
    );
  }
  const administrator = data?.data;
  if (!administrator) return <RecordPanel panel={panel} title={t('one')}>{error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />}</RecordPanel>;
  const makeLink = () => {
    setAsking(false);
    newLink.mutate(administrator, { onSuccess: ({ data: made }) => setLink({ made, name: administrator.displayName }) });
  };
  return (
    <RecordPanel panel={panel} title={administrator.loginId} note={administrator.displayName} status={<ActiveLabel active={administrator.active} />} onEdit={editing ? undefined : edit}>
      {link && <OneTimeLink {...link} onClose={() => setLink(null)} />}
      {editing ? <AdministratorForm key={round} administrator={administrator} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && !link && <Notice tone="success">{common('saved')}</Notice>}
          {newLink.isError && <Notice tone="error">{errorText.message(newLink.error)}</Notice>}
          <DetailList items={[{ label: system('displayName'), value: administrator.displayName }]} />
          <PanelButtons>
            <Button variant="outline" data-testid="action-password-link" disabled={newLink.isPending} onClick={() => setAsking(true)}><KeyRoundIcon aria-hidden />{t('newLink')}</Button>
          </PanelButtons>
        </>
      )}
      <ConfirmDialog open={asking} title={t('linkTitle', { name: administrator.displayName })} text={t(administrator.loginId === own ? 'ownLinkText' : 'linkText')}
        action={t('makeLink')} onCancel={() => setAsking(false)} onConfirm={makeLink} />
    </RecordPanel>
  );
}
