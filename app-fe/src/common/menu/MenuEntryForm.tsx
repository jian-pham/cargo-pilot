'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { between, required } from '@/common/form/validators';
import { type MenuApi, useMenuChanges } from './hooks';
import { iconName, MENU_ICONS } from './icons';
import { nameIn, NAMES_EXAMPLE, namesJson, namesText, readNames } from './names';
import { childrenOf, indexOf, keyOf, placed, siblingsOf } from './tree';
import type { MenuNode } from './types';

type Props = {
  node: MenuNode; nodes: MenuNode[]; api: MenuApi;
  /** With the key of the level that now holds the entry. */
  onSaved: (parent: string | null) => void;
  onReload: () => void; onCancel: () => void;
};

/** Changes an entry. A new one is typed in a row of the grid (new-entry.ts). */
export function MenuEntryForm({ node, nodes, api, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('menuEditor');
  const common = useTranslations('common');
  const locale = useLocale();
  const { save } = useMenuChanges(api);
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(node);
  const siblings = siblingsOf(nodes, node);
  const [index] = useState(() => indexOf(siblings, node));
  const { kind } = start;
  const parentKind = kind === 'PROGRAM' ? 'GROUP' : kind === 'GROUP' ? 'AREA' : null;
  const optionsOf = (level: MenuNode[]) => level.map((one) => ({ value: one.code, label: nameIn(one, locale) }));
  const areas = childrenOf(nodes, null);
  const form = useAppForm({
    defaultValues: { name: start.name, names: namesText(start.names), index: index as number | null, icon: iconName(start.code, start.icon), parentCode: start.parentCode ?? '' },
    onSubmit: async ({ value }) => {
      const target = parentKind && value.parentCode;
      const place = target ? `${parentKind}:${target}` : null;
      const name = value.name.trim();
      const names = readNames(value.names)!;
      const moves = target !== null && target !== (start.parentCode ?? '');
      // An entry that goes to another level stands last there, whatever index it had.
      const order = !moves && value.index !== null && value.index !== index ? placed(siblings, node, value.index) : [];
      const own = order.find((change) => keyOf(change) === keyOf(start));
      try {
        await save.mutateAsync([...order.filter((change) => change !== own), {
          kind, code: start.code, version: start.version, ...(own && { sortOrder: own.sortOrder }),
          ...(name !== start.name && { name }), ...(value.names.trim() !== namesText(start.names) && { names }),
          ...(kind === 'AREA' && value.icon !== iconName(start.code, start.icon) && { icon: value.icon }),
          ...(target && moves && { parentCode: target, sortOrder: (childrenOf(nodes, place).at(-1)?.sortOrder ?? 0) + 10 }),
        }]);
        onSaved(place);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        <form.Fields canWrite>
          <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={common('mainName')} maxLength={100} />}</form.AppField>
          <form.AppField name="names" validators={{ onSubmit: namesJson }}>{(field) => <field.TextAreaInput label={common('otherNames')} placeholder={NAMES_EXAMPLE} spellCheck={false} />}</form.AppField>
          <form.AppField name="index" validators={{ onSubmit: between(1, siblings.length) }}>{(field) => <field.NumberInput label={common('indexOf', { count: siblings.length })} />}</form.AppField>
          {kind === 'AREA' && (
            <form.AppField name="icon">{(field) => <field.SelectInput label={t('icon')} options={Object.keys(MENU_ICONS).map((name) => ({ value: name, label: t(`icons.${name}`) }))} />}</form.AppField>
          )}
          {parentKind && (
            <form.AppField name="parentCode" validators={{ onSubmit: required }}>{(field) => (parentKind === 'AREA'
              ? <field.ComboInput label={t('inArea')} options={optionsOf(areas)} />
              : <field.TreeInput label={t('inGroup')} branches={optionsOf(areas).map((area) => ({ ...area, options: optionsOf(childrenOf(nodes, `AREA:${area.value}`)) })).filter(({ options }) => options.length > 0)} />)}</form.AppField>
          )}
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
