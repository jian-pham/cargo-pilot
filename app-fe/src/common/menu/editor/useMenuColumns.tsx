import { useLocale, useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { CellSwitch } from '@/common/grid/CellSwitch';
import type { SupportedLanguage } from '@/common/languages/types';
import { shownCode } from '@/common/navigation/address';
import { iconOf, MENU_ICONS, NO_ICON } from '../icons';
import { nameIn, namesEdit, namesLine } from '../names';
import { intoLevel, isNewNode, wrongCode } from './new-entry';
import { TreeName } from '../TreeName';
import { childrenOf, keyOf, parentOf, type Row } from '../tree';
import type { MenuNode } from '../types';

/** What was changed or added here is only of use to developers, so only their build has the column (`NEXT_PUBLIC_TRIAL`). */
const SHOWS_STATE = process.env.NEXT_PUBLIC_TRIAL === 'on';

type Options = {
  nodes: MenuNode[]; languages: SupportedLanguage[];
  /** The own codes of this administrator start with it. */
  prefix: string;
  canWrite: boolean;
  /** An order or the standard is just being saved, or the table is. */
  busy: boolean; sending: boolean;
  /** The row as the tree has it now. */
  now: (row: Row) => Row | undefined;
  onFlip: (node: MenuNode) => void;
};

/** The columns of the menu as a tree, and how each is edited. */
export function useMenuColumns({ nodes, languages, prefix, canWrite, busy, sending, now, onFlip }: Options): ListColumn<Row>[] {
  const t = useTranslations('menuEditor');
  const common = useTranslations('common');
  const locale = useLocale();
  const nameOf = (node: MenuNode) => nameIn(node, locale);

  const areas = childrenOf(nodes, null);
  const choicesOf = (level: MenuNode[]) => level.map((one) => ({ value: one.code, label: nameOf(one) }));
  const holderOf = (node: MenuNode) => { const holder = parentOf(nodes, node); return holder && nameOf(holder); };
  const put = (row: Row, fields: Partial<MenuNode>): Row => ({ ...row, node: { ...row.node, ...fields } });
  /** A row that is just being moved gets another version, so nothing is typed over it. */
  const free = () => !busy;
  return [
    {
      key: 'name', header: common('name'), minWidth: 210, onNew: true, cell: (row) => <TreeName row={row} now={now(row)} muted={row.node.hidden} onFlip={onFlip} />,
      edit: { value: ({ node }) => node.name, required: true, most: 100, when: free, put: (row, name) => put(row, { name }) },
    },
    { key: 'names', header: common('otherNames'), width: 250, cell: ({ node }) => namesLine(node.names), edit: { ...namesEdit<Row>(languages, common('language'), ({ node }) => node.names, (row, names) => put(row, { names })), when: free } },
    {
      key: 'parentCode', header: t('holder'), width: 160, onNew: true, cell: ({ node }) => holderOf(node),
      edit: {
        value: ({ node }) => node.parentCode ?? '', required: true, when: ({ node }) => !busy && node.kind !== 'AREA', put: (row, parentCode) => ({ ...row, node: intoLevel(row.node, parentCode) }),
        tree: ({ node }) => (node.kind === 'GROUP' ? choicesOf(areas)
          : areas.map((area) => ({ value: area.code, label: nameOf(area), options: choicesOf(childrenOf(nodes, keyOf(area))) })).filter(({ options }) => options.length > 0)),
      },
    },
    {
      key: 'icon', header: t('icon'), width: 110, onNew: true, cell: ({ node }) => iconOf(node) !== NO_ICON && t(`icons.${iconOf(node)}`),
      // An area always has one.
      edit: { value: ({ node }) => iconOf(node), required: true, when: free, put: (row, icon) => put(row, { icon }), options: ({ node }) => [...(node.kind === 'AREA' ? [] : [NO_ICON]), ...Object.keys(MENU_ICONS)].map((name) => ({ value: name, label: t(`icons.${name}`) })) },
    },
    {
      key: 'code', header: t('code'), width: 130, onNew: true, cell: ({ node }) => (isNewNode(node) ? <span className="
        text-muted-foreground
      ">{prefix}</span> : shownCode(node)),
      edit: { value: ({ node }) => (isNewNode(node) ? prefix : node.code), put: (row, code) => put(row, { code }), required: true, most: 22, upperCase: true, when: (_, isNew) => isNew, check: (code, { node }) => wrongCode(nodes, node.kind, prefix, code) },
    },
    ...(SHOWS_STATE ? [{
      key: 'state', header: t('state'), width: 130,
      cell: ({ node }: Row) => (node.own ? <StatusLabel tone="info">{t('own')}</StatusLabel> : node.changed.length > 0 && <StatusLabel tone="warning">{t('changed')}</StatusLabel>),
    }] : []),
    {
      key: 'shown', header: t('shown'), width: 80, onNew: true,
      cell: ({ node }) => <CellSwitch checked={!node.hidden} disabled={!canWrite || busy || sending || node.fixed} aria-label={t('showEntry', { name: nameOf(node) })} data-testid={`shown-${node.code}`} />,
      edit: { toggle: true, field: 'hidden', value: ({ node }) => String(!node.hidden), when: ({ node }) => !busy && !node.fixed, put: (row, shown) => put(row, { hidden: shown !== 'true' }) },
    },
  ];
}
