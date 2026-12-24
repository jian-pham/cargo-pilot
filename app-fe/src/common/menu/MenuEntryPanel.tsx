'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { useEditing } from '@/common/form/useEditing';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { type MenuApi, useMenuNodes } from './hooks';
import { iconName } from './icons';
import { MenuEntryForm } from './MenuEntryForm';
import { nameIn } from './names';
import { idOf, indexOf, parentOf, siblingsOf } from './tree';

type Props = {
  panel: PanelState; api: MenuApi; canWrite: boolean;
  /** With the key of the level that now holds the entry. */
  onSaved: (parent: string | null) => void;
};

/** An entry of the menu beside the tree. The menu comes whole, so the entry is taken from it. */
export function MenuEntryPanel({ panel, api, canWrite, onSaved }: Props) {
  const t = useTranslations('menuEditor');
  const common = useTranslations('common');
  const locale = useLocale();
  const errorText = useErrorText();
  const { data, error, refetch } = useMenuNodes(api);
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const nodes = data?.data;
  const node = nodes?.find((one) => idOf(one) === panel.id);
  if (!nodes || !node) {
    return (
      <RecordPanel panel={panel} title={panel.id.split('.')[1] ?? ''}>
        {error || nodes ? <Notice tone="error">{error ? errorText.message(error) : common('recordMissing')}</Notice> : <Loading />}
      </RecordPanel>
    );
  }
  const levels = [];
  for (let level = parentOf(nodes, node); level; level = parentOf(nodes, level)) levels.unshift(nameIn(level, locale));
  return (
    <RecordPanel panel={panel} title={node.code} note={nameIn(node, locale)} onEdit={canWrite && !editing ? edit : undefined}>
      {editing
        ? <MenuEntryForm key={round} node={node} nodes={nodes} api={api} onReload={reload} onCancel={cancel} onSaved={(parent) => { done(); onSaved(parent); }} />
        : (
          <>
            {saved && <Notice tone="success">{common('saved')}</Notice>}
            <DetailList items={[
              { label: common('index'), value: indexOf(siblingsOf(nodes, node), node) },
              { label: common('mainName'), value: node.name },
              { label: common('otherNames'), value: Object.entries(node.names).map(([language, name]) => `${language}: ${name}`).join(', ') || null },
              ...(node.kind === 'AREA' ? [{ label: t('icon'), value: t(`icons.${iconName(node.code, node.icon)}`) }] : [{ label: t('place'), value: levels.join(' › ') || null }]),
              { label: t('shown'), value: t(node.hidden ? 'hidden' : 'visible') },
            ]} />
          </>
        )}
    </RecordPanel>
  );
}
