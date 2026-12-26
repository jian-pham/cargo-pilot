import { LockIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Program } from './types';

/** Why the code of a program cannot be changed, or undefined when it can. Packages, rights, bookmarks and the source hold any other. */
export const codeLock = ({ own, reserved, packages }: Program) => (reserved ? 'lockedReserved' : !own ? 'lockedProduct' : packages > 0 ? 'lockedInPackage' : undefined);

/** The code, and for one that cannot be changed a lock that says why when the mouse rests on the cell. */
export function CodeCell({ code, program }: { code: string; program: Program }) {
  const t = useTranslations('programs');
  const lock = codeLock(program);
  if (!lock) return code;
  const why = t(lock, { count: program.packages });
  return (
    <span title={why} className="flex items-center justify-between gap-2 text-muted-foreground">
      {code}<LockIcon role="img" aria-label={why} className="size-3.5 shrink-0" />
    </span>
  );
}
