'use client';
import { useTabPlace } from '@/common/navigation/tab-context';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';

/** The record that is open over the list of `page` (ADR 0026). `form` is what names a record, when that is not its number. */
export const useSystemPanel = (page: string, form?: RegExp) => useRecordPanel(page, useTabPlace()?.search ?? '', form);
