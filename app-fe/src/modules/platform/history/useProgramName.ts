'use client';
import { useAppContext } from '../hooks';

/** The name of a screen in the reader's language. One that the reader may not open is shown by its code. */
export function useProgramName() {
  const programs = useAppContext().data?.data.programs;
  return (code: string | null) => (code ? (programs?.find((program) => program.code === code)?.name ?? code) : '');
}
