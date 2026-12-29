'use client';
import { useState } from 'react';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { RightsTable } from '@/common/rights/RightsTable';
import { useSaveStartingRights } from '../hooks';
import type { Places } from '@/common/rights/types';
import type { StartingRights } from '../types';

export const givenIn = ({ controls }: StartingRights) => controls.filter(({ given }) => given).map((control) => control.code);

type Props = { rights: StartingRights; places: Places | undefined; onSaved: () => void; onReload: () => void; onCancel: () => void };

export function StartingRoleForm({ rights, places, onSaved, onReload, onCancel }: Props) {
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(rights);
  const save = useSaveStartingRights(start);
  const form = useAppForm({
    defaultValues: { controls: givenIn(start) },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync(value.controls);
        onSaved();
      } catch { /* shown below the table */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid grid-cols-1 gap-4">
        <form.AppField name="controls">{(field) => <RightsTable places={places} controls={start.controls} chosen={field.state.value} disabled={save.isPending} onChange={field.handleChange} />}</form.AppField>
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
