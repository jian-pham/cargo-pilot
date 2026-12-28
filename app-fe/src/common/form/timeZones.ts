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

/** The time zone of a country: `preferred` where that is one of its own, else the only one it has, otherwise ''. A browser that does not know them keeps to `preferred`. */
export function timeZoneOf(country: string, preferred = ''): string {
  if (!/^[A-Z]{2}$/.test(country)) return '';
  // Older browsers have a property, newer ones a function. TypeScript knows neither.
  const locale = new Intl.Locale(`und-${country}`) as Intl.Locale & { getTimeZones?: () => string[]; timeZones?: string[] };
  const zones = new Set((locale.getTimeZones?.() ?? locale.timeZones ?? []).map((name) => RENAMED[name] ?? name));
  if (!zones.size || zones.has(preferred)) return preferred;
  const [only, ...others] = zones;
  return only && !others.length ? only : '';
}
