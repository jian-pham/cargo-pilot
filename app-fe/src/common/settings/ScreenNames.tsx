'use client';
import { NextIntlClientProvider, useLocale, useMessages } from 'next-intl';
import { createContext, type ReactNode, useCallback, useContext, useMemo } from 'react';
import type { Page } from '@/common/navigation/page';
import type { Settings } from './types';

type Labels = Settings['labels'];
type Names = { file: NonNullable<Page['names']>; /** Our texts of that file. */ ours: Record<string, unknown>; labels: Labels };
const NamesContext = createContext<Names | null>(null);

function Renamed({ file, ours, labels, children }: Names & { children: ReactNode }) {
  const all = useMessages();
  const names = useMemo(() => ({ file, ours, labels }), [file, ours, labels]);
  // A name that is no text of the file would show nowhere, or hide a group of texts.
  const messages = useMemo(
    () => ({ ...all, [file]: { ...ours, ...Object.fromEntries(Object.entries(labels).filter(([name]) => typeof ours[name] === 'string')) } }),
    [all, file, ours, labels],
  );
  return <NamesContext value={names}><NextIntlClientProvider locale={useLocale()} messages={messages}>{children}</NextIntlClientProvider></NamesContext>;
}

/** Puts what the company calls the fields and columns of a screen over our texts, for all that stands in it. So no screen asks for a name. */
export function ScreenNames({ names, labels, children }: { names: Names['file']; labels: Labels; children: ReactNode }) {
  return <Renamed file={names} ours={useMessages()[names] as Names['ours']} labels={labels}>{children}</Renamed>;
}

/** The names of the screen around it now. */
export const useLabels = () => useContext(NamesContext)?.labels;

/** Other names of the same screen, for a form that keeps those that it started with (AC-14). */
export function KeptNames({ labels, children }: { labels: Labels | undefined; children: ReactNode }) {
  const names = useContext(NamesContext);
  return names && labels ? <Renamed {...names} labels={labels}>{children}</Renamed> : children;
}

/** Answers our name of a field or column where the company has another one, to show it on hover. */
export function useOurName() {
  const names = useContext(NamesContext);
  return useCallback((field: string | undefined) => {
    const ours = field === undefined ? undefined : names?.ours[field];
    const label = field === undefined ? undefined : names?.labels[field];
    return typeof ours === 'string' && label !== undefined && label !== ours ? ours : undefined;
  }, [names]);
}
