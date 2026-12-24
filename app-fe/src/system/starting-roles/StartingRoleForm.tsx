'use client';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { RightsTable } from '@/common/rights/RightsTable';
import { PageFailure } from '../shell/Failures';
import { Page } from '../shell/Page';
import { useSaveStartingRights, useStartingRights } from './hooks';
import type { StartingRights } from './types';

export function StartingRoleForm({ code }: { code: string }) {
  const { data, error, refetch } = useStartingRights(code);
  if (error) return <PageFailure error={error} onRetry={refetch} />;
  if (!data) return <Loading />;
  return <Editor saved={data.data} />;
}

const givenIn = ({ controls }: StartingRights) => controls.filter(({ given }) => given).map((control) => control.code);

function Editor({ saved }: { saved: StartingRights }) {
  const t = useTranslations('startingRoles');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const save = useSaveStartingRights(saved);
  const form = useAppForm({
    defaultValues: { controls: givenIn(saved) },
    onSubmit: async ({ value, formApi }) => {
      try {
        const { data } = await save.mutateAsync(value.controls);
        if (formApi.state.values === value) formApi.reset({ controls: givenIn(data) });
      } catch { /* shown below the table */ }
    },
  });
  return (
    <Page title={saved.role.name}>
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid max-w-4xl gap-4">
          <Notice tone="info">{t('onlyNew')}</Notice>
          <form.AppField name="controls">{(field) => <RightsTable controls={saved.controls} chosen={field.state.value} disabled={false} onChange={field.handleChange} />}</form.AppField>
          {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
          {save.isSuccess && <Notice tone="success">{common('saved')}</Notice>}
          <form.SubmitButton className="justify-self-start">{common('save')}</form.SubmitButton>
        </form.Frame>
      </form.AppForm>
    </Page>
  );
}
