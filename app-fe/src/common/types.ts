export type Envelope<T> = { data: T; meta: { page: number; size: number; total: number } | null };
export type ApiError = { status: number; code: string; detail: string; fields: { name: string; code: string }[] };

/** Fetches a backend path. The server and the browser each have one; screens and prefetching share the queries. */
export type Fetcher = <T>(path: string) => Promise<Envelope<T>>;
