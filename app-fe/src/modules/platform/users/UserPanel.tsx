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
import { StatusLabel } from '@/common/components/StatusLabel';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import type { ScreenProps } from '@/common/navigation/page';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { RecordHistory } from '../history/RecordHistory';
import { useAppContext } from '../hooks';
import { usePasswordLink, useUser } from './hooks';
import { UserForm } from './UserForm';

export function UserPanel({ panel, can }: { panel: PanelState } & Pick<ScreenProps, 'can'>) {
  const t = useTranslations('user');
  const common = useTranslations('common');
  const history = useTranslations('history')('title');
  const errorText = useErrorText();
  const { data, error, refetch } = useUser(panel.id);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [link, setLink] = useState<{ made: MadeLink; name: string } | null>(null);
  const [asking, setAsking] = useState(false);
  const newLink = usePasswordLink();
  const own = useAppContext({ refetchOnMount: false }).data?.data.loginId === data?.data.loginId;
  const canWrite = can('user:write');
  if (panel.id === 'new') {
    return (
      <RecordPanel panel={panel} title={t('newTitle')}>
        <UserForm user={null} canWrite={canWrite} onSaved={(made, oneTime) => {
          if (oneTime) setLink({ made: oneTime, name: made.displayName });
          panel.saved(made.id);
          setSaved(true);
        }} />
      </RecordPanel>
    );
  }
  const user = data?.data;
  if (!user) return <RecordPanel panel={panel} title={t('one')}>{error ? <Notice tone="error">{errorText.message(error)}</Notice> : <Loading />}</RecordPanel>;
  // The form starts from what the backend holds now, not from what was read when the panel was opened.
  const edit = () => void refetch().then(() => { setSaved(false); setEditing(true); });
  const makeLink = () => {
    setAsking(false);
    newLink.mutate({ id: user.id, own }, { onSuccess: ({ data: made }) => setLink({ made, name: user.displayName }) });
  };
  return (
    <RecordPanel panel={panel} title={user.loginId} note={user.displayName} onEdit={canWrite && !editing ? edit : undefined}
      views={[{ key: 'history', name: history, content: <RecordHistory path={`/users/${user.id}/history`} /> }]}
      status={<StatusLabel tone={user.active ? 'success' : 'neutral'}>{t(user.active ? 'active' : 'inactive')}</StatusLabel>}>
      {link && <OneTimeLink {...link} onClose={() => setLink(null)} />}
      {editing
        ? <UserForm user={user} canWrite={canWrite} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); setSaved(true); }} />
        : (
          <>
            {saved && !link && <Notice tone="success">{common('saved')}</Notice>}
            {newLink.isError && <Notice tone="error">{errorText.message(newLink.error)}</Notice>}
            <DetailList items={[
              { label: t('displayName'), value: user.displayName },
              { label: t('email'), value: user.email },
              { label: t('office'), value: user.office.name },
              { label: t('roles'), value: user.roles.map(({ name }) => name).join(', ') },
              { label: common('language'), value: LANGUAGE_OPTIONS.find(({ value }) => value === user.language)?.label },
            ]} />
            {user.active && canWrite && (
              <PanelButtons>
                <Button variant="outline" data-testid="action-password-link" disabled={newLink.isPending} onClick={() => setAsking(true)}><KeyRoundIcon aria-hidden />{t('newLink')}</Button>
              </PanelButtons>
            )}
          </>
        )}
      <ConfirmDialog open={asking} title={t('linkTitle', { name: user.displayName })} text={t(own ? 'ownLinkText' : 'linkText')} action={t('makeLink')}
        onCancel={() => setAsking(false)} onConfirm={makeLink} />
    </RecordPanel>
  );
}
