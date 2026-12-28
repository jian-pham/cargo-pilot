'use client';
import { useState } from 'react';

/** For settings that are saved together: `round` is the key of their form, so that it starts over with what the backend holds after a save or a reload. */
export function useSettingsRound(refetch: () => Promise<{ isSuccess: boolean }>) {
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState(false);
  return {
    round,
    /** The last round ended with a save. */
    saved,
    onSaved: () => { setSaved(true); setRound(round + 1); },
    onReload: () => void refetch().then(({ isSuccess }) => { if (isSuccess) { setSaved(false); setRound(round + 1); } }),
  };
}
