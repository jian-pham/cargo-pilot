import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';

/** Another frontend than the one of the stack says where its log is: a file in `WEB_LOG`, or the name of its container in `WEB_CONTAINER`. */
const { WEB_LOG, WEB_CONTAINER, BASE_URL, SYSTEM_URL } = process.env;
const container = WEB_CONTAINER ?? (BASE_URL || SYSTEM_URL ? undefined : 'cargo-pilot-web-1');

/** Without a log that can be read, the tests that need one are skipped. */
export const HAS_LOG = Boolean(WEB_LOG ?? container);

const read = () => (WEB_LOG ? readFileSync(WEB_LOG, 'utf8') : execFileSync('docker', ['logs', '--since', '5m', container!], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }));

/** The lines of the web server's log that hold this text. */
export const linesWith = (text: string) => read().split('\n').filter((line) => line.includes(text));

/** The only line with this text, once it is written. */
export async function lineWith(text: string) {
  await expect.poll(() => linesWith(text).length).toBe(1);
  return JSON.parse(linesWith(text)[0]!) as Record<string, unknown> & { message: string; actions: string[]; log: { level: string; logger: string } };
}

/** A trace id that no other test has. */
export const newTrace = () => Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
