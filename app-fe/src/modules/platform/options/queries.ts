import type { Fetcher } from '@/common/api/types';
import type { LogicOption } from '@/common/logic/types';
import type { Backup, BackupDetail, OptionSubject } from './types';

export const optionsQuery = (get: Fetcher) => ({ queryKey: ['options'], queryFn: () => get<OptionSubject[]>('/options') });

/** Set by a system administrator, so nothing on this screen changes it (ADR 0036). */
export const logicQuery = (get: Fetcher) => ({ queryKey: ['options', 'logic'], queryFn: () => get<LogicOption[]>('/options/logic') });

// Below the key of the options, so that a change of one also asks again what a backup would change.
export const backupListQuery = (get: Fetcher) => ({ queryKey: ['options', 'backups'], queryFn: () => get<Backup[]>('/options/backups') });

export const backupQuery = (get: Fetcher, id: string) => ({ queryKey: ['options', 'backup', id], queryFn: () => get<BackupDetail>(`/options/backups/${id}`) });
