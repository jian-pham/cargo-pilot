'use client';
import { createContext, useContext } from 'react';
import type { ColumnChoice, Settings } from './types';

const CanSetUpContext = createContext<(code: string) => boolean>(() => false);
/** `src/shell` says for which screens this user may do it. Without it nobody may, as at /system. */
export const CanSetUpProvider = CanSetUpContext.Provider;
export const useCanSetUp = () => useContext(CanSetUpContext);

/** The mode in which a company sets up a screen (02-design/screen-setup.md), as the list and the form in it need it. */
export type Setup = {
  /** The field or column that the panel is about. */
  chosen: string | null;
  choose: (name: string) => void;
  /** Whether there is anything to set for a field. */
  canChoose: (name: string) => boolean;
  /** A form tells which fields it has, in their order. What it returns takes the field away again. */
  addField: (name: string) => () => void;
  /** What counts for the fields now, as in `Settings`. */
  values: Settings['values'];
  /** With what is not saved yet. */
  columns: Settings['columns'];
  arrange: (columns: ColumnChoice[]) => void;
  /** Another text when the columns were changed anywhere but in the grid, which then starts anew. */
  round: string;
};
const SetupContext = createContext<Setup | null>(null);
export const SetupProvider = SetupContext.Provider;
/** null while a screen is used as always. */
export const useSetup = () => useContext(SetupContext);
