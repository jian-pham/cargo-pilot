import { LockIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Program } from './types';

/** Why the code of a program cannot be changed, or undefined when it can. The database of every company and the source hold that of the product. */
export const codeLock = ({ own, reserved }: Program) => (reserved ? 'lockedReserved' : !own ? 'lockedProduct' : undefined);

/** What a cell shows, and for one that cannot be changed a lock that says why when the mouse rests on it. */
export function LockedCell({ why, children }: { why: string | undefined; children: ReactNode }) {
  if (!why) return children;
  return (
    <span title={why} className="flex items-center justify-between gap-2 text-muted-foreground">
      <span className="min-w-0">{children}</span><LockIcon role="img" aria-label={why} className="size-3.5 shrink-0" />
    </span>
  );
}

export function CodeCell({ code, program }: { code: string; program: Program }) {
  const t = useTranslations('programs');
  const lock = codeLock(program);
  return <LockedCell why={lock && t(lock)}>{code}</LockedCell>;
}
