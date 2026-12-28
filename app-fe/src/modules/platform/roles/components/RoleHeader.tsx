'use client';
import { CopyIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { copyOf } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { freeNewRecord } from '@/common/navigation/tabs';
import { Button } from '@/common/ui/button';
import type { Role } from '../types';

type Props = { title: string; /** null until it is saved. */ role: Role | null; canWrite: boolean; canDelete: boolean; deleting: boolean; onDelete: () => void };

export function RoleHeader({ title, role, canWrite, canDelete, deleting, onDelete }: Props) {
  const t = useTranslations('role');
  const nav = useNavigate();
  return (
    <header>
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">{title}</h1>
        {role && canWrite && (
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" data-testid="action-copy-role" onClick={() => nav.push(copyOf(freeNewRecord('ADM_ORG_ROL'), role.id))}>
              <CopyIcon aria-hidden />{t('copy')}
            </Button>
            {canDelete && (
              <Button variant="outline" size="sm" data-testid="action-delete" disabled={deleting} onClick={onDelete}><Trash2Icon aria-hidden />{t('delete')}</Button>
            )}
          </div>
        )}
      </div>
      {role && <p className="mt-1 text-muted-foreground">{role.name}</p>}
    </header>
  );
}
