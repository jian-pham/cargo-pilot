'use client';
import axios from 'axios';
import { ApiFailure } from '@/common/api/http';
import type { ApiError } from '@/common/api/types';
import { ChoosePassword } from '@/common/components/account/ChoosePassword';
import { noteTrace } from '@/common/failures/trace';

/** Public, so not through `api`, which would ask for a session first. The link holds the company and the token, with a dot between. */
async function send(link: string, password: string) {
  const dot = link.indexOf('.');
  const { status, data, headers } = await axios.post<Partial<ApiError>>('/api/auth/password-link', { tenant: link.slice(0, Math.max(dot, 0)), token: link.slice(dot + 1), password },
    { validateStatus: () => true, headers: { 'Accept-Language': document.documentElement.lang } });
  if (status !== 204) throw new ApiFailure({ code: 'unknown', message: '', detail: '', fields: [], ...data, status }, noteTrace(headers['x-trace-id']));
}

export const UserPassword = () => <ChoosePassword send={send} signIn="/login" />;
