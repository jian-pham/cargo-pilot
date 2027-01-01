'use client';
import { Card, CardContent } from '@/common/ui/card';
import type { BlFormApi } from '../form';
import { MOST_LINES, wrongLines } from '../lines';
import { LineTable, useLineColumns } from './LineTable';

export function BlContainers({ form, disabled }: { form: BlFormApi; disabled: boolean }) {
  const columns = useLineColumns('containers');
  return (
    <Card>
      <CardContent>
        <form.AppField name="containers" validators={{ onSubmit: ({ value }) => (value.length > MOST_LINES || wrongLines(value, columns).length ? 'invalid' : undefined) }}>
          {() => <LineTable name="containers" disabled={disabled} />}
        </form.AppField>
      </CardContent>
    </Card>
  );
}
