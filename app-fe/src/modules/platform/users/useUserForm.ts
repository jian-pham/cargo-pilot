'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { MadeLink } from '@/common/components/account/OneTimeLink';
import { useAppForm } from '@/common/form';
import { useAddUser, useChangeUser } from './hooks';
import type { User, UserInput } from './types';

const valuesOf = (user: User | null): UserInput => ({
  loginId: user?.loginId ?? '', displayName: user?.displayName ?? '', email: user?.email ?? '', office: user?.office.code ?? '',
  roles: user?.roles.map(({ code }) => code) ?? [], language: user?.language ?? 'en', active: user?.active ?? true,
});

/** The form of a user, and which of the two calls saves it. A new user is handed over with the link that comes once. */
export function useUserForm(user: User | null, onSaved: (user: User, link?: MadeLink) => void) {
  const t = useTranslations('user');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(user);
  const add = useAddUser();
  const change = useChangeUser();
  const form = useAppForm({
    defaultValues: valuesOf(start),
    onSubmit: async ({ value }) => {
      try {
        if (start) onSaved((await change.mutateAsync({ saved: start, input: value })).data);
        else {
          const { data: { user: made, ...link } } = await add.mutateAsync(value);
          onSaved(made, link);
        }
      } catch { /* shown below the fields */ }
    },
  });
  const confirm = () => (start?.active && !form.state.values.active ? { title: t('stopTitle', { name: start.displayName }), text: t('stopText'), action: t('stop'), danger: true } : undefined);
  return { start, form, refusal: start ? change.error : add.error, confirm };
}
