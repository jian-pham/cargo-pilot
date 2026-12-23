'use client';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useState } from 'react';
import { Field, FieldDescription, FieldLabel } from '@/common/ui/field';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/common/ui/input-group';

/** A text to take along, such as a link that is shown only once. It cannot be changed. */
export function CopyField({ label, value, note }: { label: string; value: string; note?: string }) {
  const id = useId();
  const t = useTranslations('common');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  // A browser may refuse the clipboard. The text is selected on focus, so it can still be copied by hand.
  const copy = () => navigator.clipboard.writeText(value).then(() => setCopied(true), () => document.getElementById(id)?.focus());
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput id={id} readOnly value={value} onFocus={(e) => e.target.select()} />
        <InputGroupAddon align="inline-end">
          <InputGroupButton data-testid="action-copy" onClick={() => void copy()}>
            {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
            <span role="status">{t(copied ? 'copied' : 'copy')}</span>
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {note && <FieldDescription>{note}</FieldDescription>}
    </Field>
  );
}
