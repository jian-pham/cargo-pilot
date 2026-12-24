import type { Fetcher } from '@/common/api/types';
import type { Backup, BackupDetail, OptionSubject } from './types';

export const optionsQuery = (get: Fetcher) => ({ queryKey: ['options'], queryFn: () => get<OptionSubject[]>('/options') });

// Below the key of the options, so that a change of one also asks again what a backup would change.
export const backupListQuery = (get: Fetcher) => ({ queryKey: ['options', 'backups'], queryFn: () => get<Backup[]>('/options/backups') });

export const backupQuery = (get: Fetcher, id: string) => ({ queryKey: ['options', 'backup', id], queryFn: () => get<BackupDetail>(`/options/backups/${id}`) });
