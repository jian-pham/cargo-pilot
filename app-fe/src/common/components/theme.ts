export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** Reads the cookie's value; anything unknown follows the device. */
export const parseTheme = (value: string | undefined): Theme => THEMES.find((known) => known === value) ?? 'system';
