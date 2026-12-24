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

export type LinkFor = { id: number; name: string; made: MadeLink; /** Their panel has shown it. */ seen?: true };

/** `link` was made for somebody. It is kept by the list, because a new administrator gets one before their panel is open. */
export function AdministratorPanel({ panel, link, onLink }: { panel: PanelState; link: LinkFor | null; onLink: (link: LinkFor | null) => void }) {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, refetch } = useAdministrator(panel.id);
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const [asking, setAsking] = useState(false);
  const newLink = usePasswordLink();
  const own = useOwnLoginId();
  const administrator = data?.data;
  if (!administrator) return <RecordPanel panel={panel} title={t('one')}>{error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />}</RecordPanel>;
  const ownLink = link?.id === administrator.id ? { made: link.made, name: link.name } : null;
  const makeLink = () => {
    setAsking(false);
    newLink.mutate(administrator, { onSuccess: ({ data: made }) => onLink({ id: administrator.id, made, name: administrator.displayName }) });
  };
  return (
    <RecordPanel panel={panel} title={administrator.loginId} note={administrator.displayName} status={<ActiveLabel active={administrator.active} />} onEdit={editing ? undefined : edit}>
      {ownLink && <OneTimeLink {...ownLink} onClose={() => onLink(null)} />}
      {editing ? <AdministratorForm key={round} administrator={administrator} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && !ownLink && <Notice tone="success">{common('saved')}</Notice>}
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
