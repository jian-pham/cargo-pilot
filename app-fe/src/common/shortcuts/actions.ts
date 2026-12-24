/**
 * Every action that has a shortcut, with the keys that we give it. Users can set other keys, and what they set is kept under these
 * names, so a name never changes. The texts are in shortcuts.json. The rules are in app-document/02-design/shortcuts-of-users.md.
 */
export const ACTIONS = {
  'help.open': { keys: 'mod+/', where: 'everywhere' },
  'menu.search': { keys: 'mod+k', where: 'everywhere' },
  'tab.next': { keys: 'alt+pagedown', where: 'everywhere' },
  'tab.previous': { keys: 'alt+pageup', where: 'everywhere' },
  'tab.refresh': { keys: 'alt+r', where: 'everywhere' },
  'tab.close': { keys: 'alt+w', where: 'everywhere' },
  'list.new': { keys: 'alt+n', where: 'lists' },
  'form.save': { keys: 'mod+s', where: 'forms' },
} as const;

export type Action = keyof typeof ACTIONS;
/** What a user set differently from us. null: no keys at all. It can hold names and keys of another version of the application. */
export type OwnKeys = Record<string, string | null>;
/** The keys that count now. */
export type Keys = Record<Action, string | null>;

export const ALL_ACTIONS = Object.keys(ACTIONS) as Action[];

/** The layers in which it can stand: a form is also in a popup, a list is not. */
const LAYERS = { everywhere: ['popup', 'screen', 'app'], lists: ['screen'], forms: ['popup', 'screen'] };
const meet = (a: Action, b: Action) => a !== b && LAYERS[ACTIONS[a].where].some((layer) => LAYERS[ACTIONS[b].where].includes(layer));

const FUNCTION_KEY = /^f([1-9]|1[0-2])$/;
/** They move, send, close and correct, everywhere. */
const TAKEN = ['enter', 'escape', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'f5', 'f11', 'f12'];
/** What the browser does not give to a page, then what everybody edits text with. */
const WITH_CTRL = ['n', 't', 'w', 'pageup', 'pagedown', 'a', 'c', 'x', 'v', 'y', 'z'];

/** Whether a user can have these keys. */
export function isAllowed(keys: string) {
  const key = keys.split('+').at(-1)!;
  if (!/^(mod\+)?(alt\+)?(shift\+)?[^\s+]{1,20}$/.test(keys) || TAKEN.includes(key) || keys === 'alt+f4') return false;
  if (/^mod\+(shift\+)?[^+]+$/.test(keys) && WITH_CTRL.includes(key)) return false;
  // Without Ctrl or Alt any other key writes, deletes or scrolls.
  return keys.includes('mod+') || keys.includes('alt+') || FUNCTION_KEY.test(key);
}

/** Ours and theirs together. Where a default of ours changed into keys that the user already gave to something else, the user wins. */
export function keysInForce(own: OwnKeys): Keys {
  const usable = (action: Action) => Object.hasOwn(own, action) && (own[action] === null || isAllowed(own[action]!));
  const set = ALL_ACTIONS.filter(usable);
  return Object.fromEntries(ALL_ACTIONS.map((action) => {
    if (usable(action)) return [action, own[action]];
    const { keys } = ACTIONS[action];
    return [action, set.some((other) => own[other] === keys && meet(action, other)) ? null : keys];
  })) as Keys;
}

/** The others that would work at the same time with the same keys. */
export const usersOf = (keys: string, action: Action, inForce: Keys, among: readonly Action[]) =>
  among.filter((other) => inForce[other] === keys && meet(action, other));

/** What to keep after `action` got these keys. Whoever had them is without; what is as we have it is not kept. */
export function withKeys(own: OwnKeys, action: Action, keys: string | null, taken: readonly Action[]): OwnKeys {
  const rest = Object.entries(own).filter(([name]) => name !== action && !(taken as readonly string[]).includes(name));
  return Object.fromEntries([...rest, ...(keys === ACTIONS[action].keys ? [] : [[action, keys]]), ...taken.map((name) => [name, null])]);
}
