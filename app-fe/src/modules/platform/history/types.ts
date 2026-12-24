import type { Moment } from '@/common/api/moment';

/** Of a list, `before` is what was taken away and `after` what was added. A moment is a Moment, another record its number. */
export type FieldChange = { field: string; before: unknown; after: unknown };

/** What `change_log` and `activity_log` both say. */
type Call = {
  id: number; at: Moment; loginId: string | null; userName: string | null; office: string | null; screen: string | null;
  apiMethod: string | null; apiPath: string | null; traceId: string | null;
};
export type Change = Call & {
  module: string; entity: string; recordId: number; recordCode: string | null; action: 'CREATE' | 'UPDATE' | 'DELETE'; changes: FieldChange[];
};

export const ACTIONS = ['SIGN_IN', 'SIGN_OUT', 'END_SESSIONS', 'MAKE_LINK', 'CHOOSE_PASSWORD', 'SAVE', 'CONFIRM', 'PRINT', 'EXPORT', 'RESTORE'] as const;
export type Activity = Call & {
  module: string | null; entity: string | null; recordId: number | null; recordCode: string | null; action: (typeof ACTIONS)[number];
  status: number | null;
  /** null when it was done. */
  errorCode: string | null;
  durationMs: number | null;
  /** Sign-ins only. */
  clientIp: string | null;
};
export type ActivityDetail = { activity: Activity; changes: Change[] };
