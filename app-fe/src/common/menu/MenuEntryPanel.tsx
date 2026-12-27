'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { shownCode } from '@/common/navigation/address';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { type MenuApi, useMenuNodes } from './hooks';
import { iconOf } from './icons';
import { nameIn, namesLine } from './names';
import { idOf, parentOf } from './tree';

/** An entry of the menu beside the tree, only to read: it is changed in the table (ADR 0030). The menu comes whole, so the entry is taken from it. */
export function MenuEntryPanel({ panel, api }: { panel: PanelState; api: MenuApi }) {
  const t = useTranslations('menuEditor');
  const common = useTranslations('common');
  const locale = useLocale();
  const errorText = useErrorText();
  const { data, error } = useMenuNodes(api);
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
    <RecordPanel panel={panel} title={shownCode(node)} note={nameIn(node, locale)}>
      <DetailList items={[
        { label: common('mainName'), value: node.name },
        { label: common('otherNames'), value: namesLine(node.names) || null },
        ...(node.kind === 'AREA' ? [] : [{ label: t('place'), value: levels.join(' › ') || null }]),
        { label: t('icon'), value: t(`icons.${iconOf(node)}`) },
        { label: t('shown'), value: t(node.hidden ? 'hidden' : 'visible') },
      ]} />
    </RecordPanel>
  );
}
