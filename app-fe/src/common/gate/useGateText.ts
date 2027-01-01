'use client';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import type { TextKey } from '@/common/logic/sheet';

/** The texts of one kind of record, by the name of a field, a column or a part. The same function while the language stays. */
export function useGateText(file: string) {
  const t = useTranslations();
  return useCallback((name: string) => t(`${file}.${name}` as TextKey), [t, file]);
}
