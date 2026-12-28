import { useState } from 'react';

/** What the backend answers when a save with this key was done already, with other content. */
const SAVED_BEFORE = 'savedBefore';

/** `crypto.randomUUID` is missing where the page comes over plain http. */
function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

/** Says which save a call is, so that one that is sent twice, such as after a lost answer, makes one record (ADR 0023). */
export class SaveKey {
  private key: string | null = null;
  constructor(private readonly ofTable: boolean) {}
  get value() { return (this.key ??= newKey()); }
  saved() { this.key = null; }
  /**
   * A refused save keeps its key. A form that was told of an earlier save must be opened again. A table stays open: the user was told,
   * and its next save is another one, whose codes and versions the backend checks.
   */
  refused(code: string) { if (this.ofTable && code === SAVED_BEFORE) this.key = null; }
}

/** The key of one form, from its opening until a save succeeds. Give it to `api.create`. */
export const useSaveKey = () => useState(() => new SaveKey(false))[0];
/** The same for a table that is saved as a whole. */
export const useTableSaveKey = () => useState(() => new SaveKey(true))[0];
