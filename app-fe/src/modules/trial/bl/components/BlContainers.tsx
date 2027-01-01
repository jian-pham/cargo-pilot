'use client';
import { LineTable, useLineCheck } from '@/common/gate/LineTable';
import { Card, CardContent } from '@/common/ui/card';
import type { OpenBl } from '../gate';

export function BlContainers({ open: { form }, disabled }: { open: OpenBl; disabled: boolean }) {
  return (
    <Card>
      <CardContent>
        <form.AppField name="containers" validators={useLineCheck('containers')}>{() => <LineTable name="containers" disabled={disabled} />}</form.AppField>
      </CardContent>
    </Card>
  );
}
