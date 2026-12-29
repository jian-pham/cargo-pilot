'use client';
import { useTranslations } from 'next-intl';
import type { MadeLink } from '@/common/components/account/OneTimeLink';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { Button } from '@/common/ui/button';
import { useFirstAdministrator } from '../hooks';

type Props = { code: string; onMade: (made: MadeLink, name: string) => void; onReload: () => void; onCancel: () => void };

/** Names the first user of an active tenant. The answer is a link that is shown once. */
export function FirstAdministratorForm({ code, onMade, onReload, onCancel }: Props) {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const make = useFirstAdministrator(code);
  const form = useAppForm({
    defaultValues: { loginId: '', displayName: '', email: '' },
    onSubmit: async ({ value }) => {
      try {
        onMade((await make.mutateAsync(value)).data, value.displayName);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame confirm={false} refusal={make.error} className="grid gap-4" data-testid="form-first-administrator">
        <h3 className="font-semibold">{t('firstAdministrator')}</h3>
        <p className="text-muted-foreground">{t('firstAdministratorText')}</p>
        <form.Fields canWrite>
          <form.AppField name="loginId" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('loginId')} maxLength={50} autoComplete="off" />}</form.AppField>
          <form.AppField name="displayName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} autoComplete="off" />}</form.AppField>
          <form.AppField name="email" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('email')} type="email" maxLength={200} autoComplete="off" />}</form.AppField>
        </form.Fields>
        {make.isError && <SaveFailure error={make.error} onReload={onReload} />}
        <PanelButtons>
          <Button variant="outline" data-testid="action-cancel-edit" onClick={onCancel}>{common('cancel')}</Button>
          <form.SubmitButton>{t('makeLink')}</form.SubmitButton>
        </PanelButtons>
      </form.Frame>
    </form.AppForm>
  );
}
