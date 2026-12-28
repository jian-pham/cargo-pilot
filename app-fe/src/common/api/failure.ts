import type { AxiosResponse } from 'axios';
import { noteTrace } from '../failures/trace';
import type { ApiError } from './types';

export class ApiFailure extends Error {
  /** `traceId` finds the lines of the backend about this call. */
  constructor(readonly error: ApiError, readonly traceId?: string) {
    super(error.detail);
    this.name = 'ApiFailure';
  }
}

/** Of any answer that is no success. What stands before the backend may send another body than a Problem. */
export function failureOf({ status, data, headers }: Pick<AxiosResponse<unknown>, 'status' | 'data' | 'headers'>) {
  const known = typeof data === 'object' && data !== null && 'code' in data ? (data as ApiError) : null;
  return new ApiFailure(known ?? { status, code: 'unknown', message: '', detail: '', fields: [] }, noteTrace(headers['x-trace-id']));
}

/** The status the backend refused with, or null when there was no answer. */
export const statusOf = (error: unknown) => (error instanceof ApiFailure ? error.error.status : null);

/** For a failure that only the log explains. A refusal explains itself. */
export const traceOf = (error: unknown) => (error instanceof ApiFailure && error.error.status >= 500 ? error.traceId : undefined);

/** What the user can solve, alone or with an administrator, is a warning. The rest is an error. */
export const toneOf = (status: number | null) => (status === 401 || status === 403 || status === 409 ? 'warning' : 'error');
