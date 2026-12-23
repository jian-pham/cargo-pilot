'use client';
import { useStore } from '@tanstack/react-form';
import { useTranslations } from 'next-intl';
import { useContext } from 'react';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { withFieldGroup } from '@/common/form';
import { RefusalContext } from '@/common/form/context';
import { between, required } from '@/common/form/validators';
import { Button } from '@/common/ui/button';
import { useTestConnection } from './hooks';
import { connectionRefusal } from './refusal';
import type { Connection } from './types';

/** What a form of a connection holds. A number is null while its box is empty. */
export type ConnectionValues = Omit<Connection, 'port' | 'poolSize'> & { port: number | null; poolSize: number | null };
export const EMPTY_CONNECTION: ConnectionValues = { host: '', port: 5432, databaseName: '', username: '', password: '', poolSize: 5 };
const NAMES = ['host', 'port', 'databaseName', 'username', 'password', 'poolSize'] as const;

/** To be placed at `connection` of a form. The button tries what is typed, without saving it. */
export const ConnectionFields = withFieldGroup({
  defaultValues: EMPTY_CONNECTION,
  render: function Fields({ group }) {
    const t = useTranslations('tenants');
    const errorText = useErrorText();
    const test = useTestConnection();
    const values = useStore(group.store, (state) => state.values);
    // A result says nothing about what was typed after it.
    const current = NAMES.every((name) => test.variables?.[name] === values[name]);
    const failure = current ? test.error : null;
    const refusal = connectionRefusal([...NAMES], failure, useContext(RefusalContext));
    const tryIt = async () => {
      const problems = await Promise.all(NAMES.map((name) => group.validateField(name, 'submit')));
      if (!problems.flat().length) test.mutate(group.state.values as Connection);
    };
    return (
      <RefusalContext value={refusal}>
        <Notice tone="info">{t('databaseFirst')}</Notice>
        <div className="grid grid-cols-2 items-start gap-4">
          <group.AppField name="host" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('host')} maxLength={253} autoComplete="off" />}</group.AppField>
          <group.AppField name="port" validators={{ onSubmit: between(1, 65535) }}>{(field) => <field.NumberInput label={t('port')} />}</group.AppField>
          <group.AppField name="databaseName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('databaseName')} maxLength={63} autoComplete="off" />}</group.AppField>
          <group.AppField name="poolSize" validators={{ onSubmit: between(1, 50) }}>{(field) => <field.NumberInput label={t('poolSize')} />}</group.AppField>
          <group.AppField name="username" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('username')} maxLength={63} autoComplete="off" />}</group.AppField>
          <group.AppField name="password" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('password')} type="password" autoComplete="new-password" />}</group.AppField>
        </div>
        <div className="flex min-h-9 items-center gap-3">
          <Button variant="outline" data-testid="action-test" disabled={test.isPending} onClick={() => void tryIt()}>{t(test.isPending ? 'testing' : 'test')}</Button>
          {failure && <Notice tone="error" className="w-auto">{errorText.message(failure)}</Notice>}
          {current && test.isSuccess && <Notice tone="success" className="w-auto">{t('testWorked')}</Notice>}
        </div>
      </RefusalContext>
    );
  },
});
