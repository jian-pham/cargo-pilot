const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);
/** Held with another key, or no key at all. */
const NO_KEY = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'NumLock', 'Dead', 'Process', 'Unidentified'];
/** These would be mistaken for what stands between two keys. */
const SPELLED: Record<string, string> = { '+': 'plus', ' ': 'space' };

/** Lower case and in this order: `mod+alt+shift+k`. `mod` is Ctrl, and Cmd on a Mac. null for a key that is only being held. */
export function pressed(event: KeyboardEvent): string | null {
  if (event.isComposing || event.repeat || event.getModifierState('AltGraph') || NO_KEY.includes(event.key)) return null;
  // With Alt a Mac gives another character, so the place of the key on the keyboard decides.
  const letter = /^[a-z0-9]$/i.test(event.key) ? event.key : /^(?:Key|Digit)(.)$/.exec(event.code)?.[1] ?? SPELLED[event.key] ?? event.key;
  return [(isMac() ? event.metaKey : event.ctrlKey) && 'mod', event.altKey && 'alt', event.shiftKey && 'shift', letter.toLowerCase()].filter(Boolean).join('+');
}

/** null also for a key that writes into a field. */
export function keysOf(event: KeyboardEvent): string | null {
  const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]') !== null;
  const keys = pressed(event);
  return typing && keys && !/^(mod|alt)\+/.test(keys) && !/^F\d+$/.test(event.key) ? null : keys;
}

const WRITTEN: Record<string, string> = { plus: '+', pageup: 'PageUp', pagedown: 'PageDown' };
/** As it is written on the keyboard: `Ctrl + S`. */
export const showKeys = (keys: string) =>
  keys.split('+').map((key) => (key === 'mod' ? (isMac() ? '⌘' : 'Ctrl') : WRITTEN[key] ?? (key.length === 1 ? key.toUpperCase() : key[0]!.toUpperCase() + key.slice(1)))).join(' + ');
