import { create } from 'zustand';
import { anyUnsaved } from '../navigation/unsaved';

/** The question for the password, while a session is over and something typed would be lost with the page. `SessionEnded` draws it. */
export const useEnded = create<{ answer: ((signedIn: boolean) => void) | null }>(() => ({ answer: null }));

let asked: Promise<boolean> | undefined;

/** Waits until the same user has signed in again, on top of the page. False when nothing would be lost, or the user would rather leave. One question for all calls that wait. */
export function resume(): Promise<boolean> {
  if (asked) return asked;
  if (!anyUnsaved()) return Promise.resolve(false);
  asked = new Promise<boolean>((resolve) => { useEnded.setState({ answer: resolve }); })
    .finally(() => { asked = undefined; useEnded.setState({ answer: null }); });
  return asked;
}
