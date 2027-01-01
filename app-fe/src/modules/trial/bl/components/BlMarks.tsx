'use client';
import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/common/ui/card';
import type { OpenBl } from '../gate';

/** The two long texts as they would be printed. */
export function BlMarks({ open: { form } }: { open: OpenBl }) {
  const t = useTranslations('demoBl');
  return (
    <Card>
      <CardContent className="grid items-start gap-4 @3xl:grid-cols-[1fr_2fr]">
        <form.AppField name="marks">{(field) => <field.TextAreaInput label={t('marks')} maxLength={2000} className="
          *:data-[slot=textarea]:min-h-72
        " />}</form.AppField>
        <form.AppField name="goods">{(field) => <field.TextAreaInput label={t('goods')} maxLength={2000} className="
          *:data-[slot=textarea]:min-h-72
        " />}</form.AppField>
      </CardContent>
    </Card>
  );
}
