'use client';
import axios from 'axios';
import { ApiFailure } from '@/common/api/http';
import type { ApiError } from '@/common/api/types';
import { ChoosePassword } from '@/common/components/account/ChoosePassword';
import { noteTrace } from '@/common/failures/trace';

/** Public, so not through systemApi, which would ask for a session first. A refusal is thrown as ApiFailure all the same. */
async function send(token: string, password: string) {
  const { status, data, headers } = await axios.post<Partial<ApiError>>('/api/system/auth/password', { token, password },
    { validateStatus: () => true, headers: { 'Accept-Language': document.documentElement.lang } });
  if (status !== 204) throw new ApiFailure({ code: 'unknown', message: '', detail: '', fields: [], ...data, status }, noteTrace(headers['x-trace-id']));
}

export const SystemPassword = () => <ChoosePassword send={send} signIn="/system/login" />;
