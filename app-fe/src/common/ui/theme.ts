export type Theme = 'light' | 'dark' | 'system';

/** Reads the cookie's value; anything unknown follows the device. */
export const parseTheme = (value: string | undefined): Theme => (value === 'light' || value === 'dark' ? value : 'system');
