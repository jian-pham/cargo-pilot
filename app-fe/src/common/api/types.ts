/** The backend's shapes, under the backend's names: `common/web` in app-be. Written by hand until they are generated (ADR 0007). */
export type PageMeta = { page: number; size: number; total: number };

/** Every success body. `meta` is present for paged lists only. */
export type Envelope<T> = { data: T; meta: PageMeta | null };

/** What every list accepts. The backend fills in what is left out: page 0, 50 rows. */
export type PageQuery = { q?: string; page?: number; size?: number };

/** Every refusal body. `code` is translated; `detail` is for logs. A field's code names the broken constraint. */
export type ApiError = { status: number; code: string; detail: string; fields: { name: string; code: string }[] };

/** Reads a backend path. The server and the browser each have one; screens and prefetching share the queries. */
export type Fetcher = <T>(path: string, query?: PageQuery) => Promise<Envelope<T>>;
