'use client';
import { ApiFailure } from '@/common/api/http';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';

/** Why a file was refused, with each option that is wrong. */
export function RefusedFile({ error }: { error: unknown }) {
  const fields = error instanceof ApiFailure ? error.error.fields : [];
  return (
    <FailureNotice error={error}>
      {fields.length > 0 && <ul className="mt-1 list-disc pl-5">{fields.map(({ name, message }) => <li key={name} className="
        wrap-break-word
      ">{name.replace(/^(file\.)?sections\./, '')}: {message}</li>)}</ul>}
    </FailureNotice>
  );
}
