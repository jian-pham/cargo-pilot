import type { Option } from './labelled';

/** Browsers list some time zones under the name they had before. People search for, and other systems expect, the present one. */
const RENAMED: Record<string, string> = {
  'Africa/Asmera': 'Africa/Asmara', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'America/Godthab': 'America/Nuuk',
  'America/Indianapolis': 'America/Indiana/Indianapolis', 'America/Louisville': 'America/Kentucky/Louisville', 'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv', 'Pacific/Enderbury': 'Pacific/Kanton', 'Pacific/Ponape': 'Pacific/Pohnpei', 'Pacific/Truk': 'Pacific/Chuuk',
};

/** Every time zone, by the name of a place. */
export const timeZoneOptions = (): Option[] =>
  [...new Set(Intl.supportedValuesOf('timeZone').map((name) => RENAMED[name] ?? name))].sort().map((name) => ({ value: name, label: name }));

/** The time zone of a country that has only one, otherwise ''. A browser that does not know them suggests nothing. */
export function onlyTimeZoneOf(country: string): string {
  if (!/^[A-Z]{2}$/.test(country)) return '';
  // Older browsers have a property, newer ones a function. TypeScript knows neither.
  const locale = new Intl.Locale(`und-${country}`) as Intl.Locale & { getTimeZones?: () => string[]; timeZones?: string[] };
  const [only, ...others] = new Set((locale.getTimeZones?.() ?? locale.timeZones ?? []).map((name) => RENAMED[name] ?? name));
  return only && !others.length ? only : '';
}
