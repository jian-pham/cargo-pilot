import { create } from 'zustand';

type Tried = { tried: Record<string, string>; choose: (name: string, value: string) => void; forget: () => void };

/** What somebody tries on the demo, for all three screens until the page is loaded again. The choices of the company stay as they are. */
export const useTried = create<Tried>((set) => ({
  tried: {},
  choose: (name, value) => set(({ tried }) => ({ tried: { ...tried, [name]: value } })),
  forget: () => set({ tried: {} }),
}));
