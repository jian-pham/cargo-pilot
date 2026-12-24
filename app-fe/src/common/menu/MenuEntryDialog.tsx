'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/common/ui/dialog';
import { type MenuApi, useMenuChanges } from './hooks';
import { iconName, MENU_ICONS } from './icons';
import type { Kind, MenuNode } from './types';

/** An entry to change, or the kind and place of a new one. */
export type Editing = { node: MenuNode } | { kind: Exclude<Kind, 'PROGRAM'>; parentCode: string | null };
type Props = {
  editing: Editing; nodes: MenuNode[]; prefix: string; api: MenuApi;
  /** The number behind the last entry of a level. */
  lastIn: (parent: string | null) => number;
  onClose: () => void;
  /** With the level that now holds the entry. */
  onSaved: (parent: string | null) => void;
};

export function MenuEntryDialog({ editing, nodes, prefix, api, lastIn, onClose, onSaved }: Props) {
  const t = useTranslations('menuEditor');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const vi = useLocale() === 'vi';
  const { save } = useMenuChanges(api);
  const node = 'node' in editing ? editing.node : null;
  const { kind, parentCode } = node ?? (editing as Exclude<Editing, { node: MenuNode }>);
  const parentKind = kind === 'PROGRAM' ? 'GROUP' : kind === 'GROUP' ? 'AREA' : null;
  const nameOf = (one: MenuNode) => (vi ? one.nameVi : one.nameEn);
  const areaOf = (one: MenuNode) => nodes.find((other) => other.kind === 'AREA' && other.code === one.parentCode);
  const parents = nodes.filter((other) => other.kind === parentKind)
    .map((other) => ({ value: other.code, label: other.kind === 'GROUP' && areaOf(other) ? `${nameOf(areaOf(other)!)} › ${nameOf(other)}` : nameOf(other) }));
  const code = ({ value }: { value: string }) =>
    (!value ? 'NotBlank' : !new RegExp(`^${prefix}[A-Z0-9]{2,20}$`).test(value) ? 'Pattern' : nodes.some((other) => other.kind === kind && other.code === value) ? 'codeUsed' : undefined);
  const form = useAppForm({
    defaultValues: {
      code: node?.code ?? prefix, nameEn: node?.nameEn ?? '', nameVi: node?.nameVi ?? '', icon: iconName(node?.code ?? '', node?.icon), parentCode: parentCode ?? '',
    },
    onSubmit: async ({ value }) => {
      const target = parentKind && value.parentCode;
      const place = target ? `${parentKind}:${target}` : null;
      const names = { nameEn: value.nameEn.trim(), nameVi: value.nameVi.trim() };
      const start = form.options.defaultValues!;
      try {
        await save.mutateAsync([node ? {
          kind, code: node.code, version: node.version,
          ...(names.nameEn !== node.nameEn && { nameEn: names.nameEn }), ...(names.nameVi !== node.nameVi && { nameVi: names.nameVi }),
          ...(kind === 'AREA' && value.icon !== start.icon && { icon: value.icon }),
          ...(target && target !== node.parentCode && { parentCode: target, sortOrder: lastIn(place) }),
        } : { kind, code: value.code, version: null, ...names, parentCode: target || null, sortOrder: lastIn(place), ...(kind === 'AREA' && { icon: value.icon }) }]);
        onSaved(place);
        onClose();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    // A click beside it does not close it, so what was typed is not lost by accident.
    <Dialog open disablePointerDismissal onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{node ? nameOf(node) : t(kind === 'AREA' ? 'newArea' : 'newGroup')}</DialogTitle>
          <DialogDescription>{node ? node.code : t('codeText', { prefix })}</DialogDescription>
        </DialogHeader>
        <form.AppForm>
          <form.Frame refusal={save.error} className="grid gap-4">
            {!node && <form.AppField name="code" validators={{ onSubmit: code }}>{(field) => <field.TextInput label={t('code')} upperCase maxLength={22} autoComplete="off" />}</form.AppField>}
            <form.AppField name="nameEn" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('nameEn')} maxLength={100} />}</form.AppField>
            <form.AppField name="nameVi" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('nameVi')} maxLength={100} />}</form.AppField>
            {kind === 'AREA' && (
              <form.AppField name="icon">{(field) => <field.SelectInput label={t('icon')} options={Object.keys(MENU_ICONS).map((name) => ({ value: name, label: t(`icons.${name}`) }))} />}</form.AppField>
            )}
            {parentKind && (
              <form.AppField name="parentCode" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label={t(parentKind === 'AREA' ? 'inArea' : 'inGroup')} options={parents} />}</form.AppField>
            )}
            {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
            <form.SubmitButton className="justify-self-end">{common('save')}</form.SubmitButton>
          </form.Frame>
        </form.AppForm>
      </DialogContent>
    </Dialog>
  );
}
