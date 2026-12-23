import 'server-only';
import { forward, problem } from '@/common/api/forward';

const COOKIE = 'cp_system_refresh';
export const SYSTEM_API = '/api/system/';
const PATH = `${SYSTEM_API}auth`;

const readCookie = (request: Request) => request.headers.get('cookie')?.split('; ').find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

function setCookie(request: Request, token: string) {
  const secure = (request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol).startsWith('https') ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=${PATH}; HttpOnly; SameSite=Strict${secure}${token ? '' : '; Max-Age=0'}`;
}

/**
 * The refresh token stays here: it goes into a cookie that no script can read, and is added again when it is needed.
 * It is a session cookie, so closing the browser signs out.
 */
export async function forwardSystem(request: Request): Promise<Response> {
  const call = request.method === 'POST' ? new URL(request.url).pathname.slice(PATH.length) : '';
  if (call !== '/login' && call !== '/refresh' && call !== '/logout') return forward(request);

  const refreshToken = readCookie(request);
  if (call === '/refresh' && !refreshToken) return problem(401, 'badRefreshToken', 'no session in this browser');
  const answer = await forward(request, call === '/login' ? undefined : JSON.stringify({ refreshToken: refreshToken ?? '' }));
  const headers = new Headers(answer.headers);
  if (call === '/logout' || (call === '/refresh' && answer.status === 401)) headers.set('set-cookie', setCookie(request, ''));
  if (call === '/logout' || !answer.ok) return new Response(answer.body, { status: answer.status, headers });

  const { data } = (await answer.json()) as { data: { refreshToken: string } };
  const { refreshToken: next, ...rest } = data;
  headers.set('set-cookie', setCookie(request, next));
  return Response.json({ data: rest, meta: null }, { status: answer.status, headers });
}
