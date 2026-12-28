import type { Instrumentation } from 'next';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NODE_ENV === 'production') (await import('@/common/failures/console')).logConsole();
}

/** An error while a page was made or a call was forwarded. The digest is also in the report of the browser that met it. */
export const onRequestError: Instrumentation.onRequestError = async (error, { method, path }, { routePath, routeType }) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const [{ errorFields, log }, { cleanPath }] = await Promise.all([import('@/common/failures/log'), import('@/common/failures/clean')]);
  const fields = errorFields(error);
  const cleaned = cleanPath(path);
  log('ERROR', 'render', `${method} ${cleaned} failed with ${fields.error.type}: ${fields.error.message}`, { ...fields, method, path: cleaned, route: routePath, routeType });
};
