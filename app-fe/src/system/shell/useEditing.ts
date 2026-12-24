'use client';
import { useState } from 'react';

/** Whether the panel of a record shows its facts or the form. `refetch` asks for the record: a form starts from what the backend holds now. */
export function useEditing(refetch: () => Promise<{ isSuccess: boolean }>) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [round, setRound] = useState(0);
  return {
    editing,
    /** Says so until the next edit. */
    saved,
    /** The key of the form, so that it starts over after `reload`. */
    round,
    edit: () => void refetch().then(({ isSuccess }) => { if (isSuccess) { setSaved(false); setEditing(true); } }),
    reload: () => void refetch().then(({ isSuccess }) => { if (isSuccess) setRound((n) => n + 1); }),
    cancel: () => setEditing(false),
    done: () => { setEditing(false); setSaved(true); },
  };
}
