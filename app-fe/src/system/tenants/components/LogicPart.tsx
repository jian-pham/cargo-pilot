'use client';
import { useTranslations } from 'next-intl';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { PanelButtons } from '@/common/components/PanelButtons';
import type { useEditing } from '@/common/form/useEditing';
import { LogicFacts } from '@/common/logic/LogicFacts';
import { Button } from '@/common/ui/button';
import { PageFailure } from '../../shell/Failures';
import type { useTenantLogic } from '../hooks';
import { LogicForm } from './LogicForm';

type Props = { query: ReturnType<typeof useTenantLogic>; form: ReturnType<typeof useEditing>; busy: boolean };

export function LogicPart({ query: { data, error, refetch }, form, busy }: Props) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const logic = data?.data;
  if (!logic) return error ? <PageFailure error={error} onRetry={refetch} /> : <Loading />;
  if (form.editing) return <LogicForm key={form.round} logic={logic} onReload={form.reload} onCancel={form.cancel} onSaved={form.done} />;
  return (
    <>
      {form.saved && <Notice tone="success">{common('saved')}</Notice>}
      <p className="text-muted-foreground">{t('logicText')}</p>
      <LogicFacts options={logic.options} />
      <PanelButtons><Button data-testid="action-change-logic" disabled={busy} onClick={form.edit}>{t('changeLogic')}</Button></PanelButtons>
    </>
  );
}
