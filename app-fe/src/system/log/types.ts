import type { Moment } from '@/common/api/moment';

/** Shapes of app-document/02-design/system-api.md. */
export type LogValues = Record<string, string | number | boolean | null>;
export type LogLine = {
  id: number; at: Moment; by: string; action: string;
  /** Null for a change of a customer, package or administrator, which then stands in the values. */
  tenantCode: string | null; before: LogValues | null; after: LogValues | null;
};
