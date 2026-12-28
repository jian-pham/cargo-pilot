'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PageButtons } from '@/common/buttons/PageButtons';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { type MadeLink, OneTimeLink } from '@/common/components/OneTimeLink';
import { RecordPanel } from '@/common/components/RecordPanel';
import { FailureNotice } from '@/common/components/SaveFailure';
import { RecordFailure } from '@/common/components/StatePage';
import { StatusLabel } from '@/common/components/StatusLabel';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import { useEditing } from '@/common/form/useEditing';
import type { ScreenProps } from '@/common/navigation/page';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { RecordHistory } from '../../history/components/RecordHistory';
import { useAppContext } from '../../hooks';
import { usePasswordLink, useUser } from '../hooks';
import { UserForm } from './UserForm';

export function UserPanel({ panel, can, buttons }: { panel: PanelState } & Pick<ScreenProps, 'can' | 'buttons'>) {
  const t = useTranslations('user');
  const common = useTranslations('common');
  const history = useTranslations('history')('title');
  const { data, error, refetch } = useUser(panel.id);
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const [added, setAdded] = useState(false);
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
          setAdded(true);
        }} />
      </RecordPanel>
    );
  }
  const user = data?.data;
  if (!user) return <RecordPanel panel={panel} title={t('one')}>{error ? <RecordFailure error={error} onRetry={refetch} /> : <Loading />}</RecordPanel>;
  const makeLink = () => {
    setAsking(false);
    newLink.mutate({ id: user.id, own }, { onSuccess: ({ data: made }) => setLink({ made, name: user.displayName }) });
  };
  return (
    <RecordPanel panel={panel} title={user.loginId} failure={error} note={user.displayName} onEdit={canWrite && !editing ? () => { setAdded(false); edit(); } : undefined}
      views={[{ key: 'history', name: history, content: <RecordHistory path={`/users/${user.id}/history`} /> }]}
      status={<StatusLabel tone={user.active ? 'success' : 'neutral'}>{t(user.active ? 'active' : 'inactive')}</StatusLabel>}>
      {link && <OneTimeLink {...link} onClose={() => setLink(null)} />}
      {editing
        ? <UserForm key={round} user={user} canWrite={canWrite} onReload={reload} onCancel={cancel} onSaved={done} />
        : (
          <>
            {(saved || added) && !link && <Notice tone="success">{common('saved')}</Notice>}
            {newLink.isError && <FailureNotice error={newLink.error} />}
            <DetailList items={[
              { label: t('displayName'), value: user.displayName },
              { label: t('email'), value: user.email },
              { label: t('office'), value: user.office.name },
              { label: t('roles'), value: user.roles.map(({ name }) => name).join(', ') },
              { label: common('language'), value: LANGUAGE_OPTIONS.find(({ value }) => value === user.language)?.label },
            ]} />
            <PageButtons place="PANEL" buttons={buttons} record={user} functions={{ 'password-link': { run: () => setAsking(true), disabled: !user.active || newLink.isPending } }} />
          </>
        )}
      <ConfirmDialog open={asking} title={t('linkTitle', { name: user.displayName })} text={t(own ? 'ownLinkText' : 'linkText')} action={t('makeLink')}
        onCancel={() => setAsking(false)} onConfirm={makeLink} />
    </RecordPanel>
  );
}
