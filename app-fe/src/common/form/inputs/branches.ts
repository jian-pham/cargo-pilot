import { plain } from '@/common/menu/tree';
import type { Option } from '../labelled';

/** Something that is only opened, and holds what can be chosen. */
export type Branch = Option & { options: Option[] };

/** The branches with what a search finds in them, with or without accents. Null while nothing is searched. */
export function foundBranches(branches: Branch[], search: string): Branch[] | null {
  const words = plain(search).split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const matches = (...texts: string[]) => { const text = plain(texts.join(' ')); return words.every((word) => text.includes(word)); };
  return branches
    .map((branch) => ({ ...branch, options: branch.options.filter((option) => matches(branch.label, option.label)) }))
    .filter(({ options }) => options.length > 0);
}
