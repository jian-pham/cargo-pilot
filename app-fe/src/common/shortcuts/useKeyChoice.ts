import { useState } from 'react';
import { type Action, isAllowed, keysInForce, type OwnKeys, usersOf, withKeys } from './actions';
import { useNextKeys } from './useNextKeys';

type Options = {
  own: OwnKeys;
  save: (own: OwnKeys) => void;
  /** Those that this site has. */
  actions: readonly Action[];
  /** Keys were pressed to find who has them. */
  onSearch: (keys: string) => void;
};
/** Keys that somebody else has, and whom they are wanted for. */
export type Question = { action: Action; keys: string; taken: Action[] };

/** Asking for keys and giving them to an action. */
export function useKeyChoice({ own, save, actions, onSearch }: Options) {
  /** Whose keys are being asked for: those of an action, or those to search by. */
  const [asking, setAsking] = useState<Action | 'search' | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const inForce = keysInForce(own);

  function ask(who: Action | 'search') {
    setAsking(who);
    setRefused(null);
    setQuestion(null);
  }
  /** Keys that others have are taken from them only after the user said so. */
  function give(action: Action, keys: string | null) {
    const taken = keys === null ? [] : usersOf(keys, action, inForce, actions);
    setAsking(null);
    setRefused(null);
    if (keys !== null && taken.length) setQuestion({ action, keys, taken });
    else {
      setQuestion(null);
      if (keys !== inForce[action]) save(withKeys(own, action, keys, []));
    }
  }
  useNextKeys(asking !== null, (keys) => {
    if (asking === 'search') {
      onSearch(keys);
      setAsking(null);
    } else if (keys === 'delete') give(asking!, null);
    else if (isAllowed(keys)) give(asking!, keys);
    else setRefused(keys);
  }, () => { setAsking(null); setRefused(null); });

  return {
    asking, refused, question, inForce, ask, give,
    take: ({ action, keys, taken }: Question) => { save(withKeys(own, action, keys, taken)); setQuestion(null); },
    leave: () => setQuestion(null),
    resetAll: () => { setQuestion(null); save({}); },
  };
}
