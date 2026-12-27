import { create } from 'zustand';

type Asked = { warnings: string[]; answer: (goOn: boolean) => void };

/** Saves that wait for an answer, the oldest first: two tabs can save at the same time. */
export const useWarnings = create<{ waiting: Asked[] }>(() => ({ waiting: [] }));

/** Shows the warnings and waits until the user decides. `WarningQuestion` draws it. */
export const askWarnings = (warnings: string[]) => new Promise<boolean>((resolve) => {
  const asked: Asked = {
    warnings,
    answer: (goOn) => {
      useWarnings.setState(({ waiting }) => ({ waiting: waiting.filter((one) => one !== asked) }));
      resolve(goOn);
    },
  };
  useWarnings.setState(({ waiting }) => ({ waiting: [...waiting, asked] }));
});
