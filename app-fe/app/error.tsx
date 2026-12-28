'use client';
import { CrashPage } from '@/common/failures/CrashPage';

/** Below the root layout, for both sites. A screen in a tab has a boundary of its own (`TabBoundary`). */
export default function ErrorPage({ error }: { error: unknown }) {
  return <CrashPage error={error} />;
}
