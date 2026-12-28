import 'server-only';

const MOST_BYTES = 16 * 1024;
/** How long a body may take: a slow one would hold its place for ever. */
const PATIENCE = 5000;

/** The body, or null when it is too long, whatever its headers say, or takes too long. */
export async function readBody({ body, headers }: Request): Promise<string | null> {
  if (!body || Number(headers.get('content-length') ?? 0) > MOST_BYTES) return null;
  const reader = body.getReader();
  // Whoever waits for more gets an end then, as if all had come.
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    void reader.cancel().catch(() => {});
  }, PATIENCE);
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return late ? null : Buffer.concat(parts).toString();
      size += value.byteLength;
      if (size > MOST_BYTES) {
        void reader.cancel().catch(() => {});
        return null;
      }
      parts.push(value);
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
