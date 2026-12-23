'use client';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import type { Option } from '@/common/form/labelled';

/** ISO 3166-1. The browser knows the name of each code, but cannot list the codes. */
const COUNTRIES = `
  AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN
  CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM
  HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK
  ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW
  SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI
  VN VU WF WS YE YT ZA ZM ZW`.trim().split(/\s+/);

/** Browsers list some time zones under the name they had before. People search for, and other systems expect, the present one. */
const RENAMED: Record<string, string> = {
  'Africa/Asmera': 'Africa/Asmara', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'America/Godthab': 'America/Nuuk',
  'America/Indianapolis': 'America/Indiana/Indianapolis', 'America/Louisville': 'America/Kentucky/Louisville', 'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv', 'Pacific/Enderbury': 'Pacific/Kanton', 'Pacific/Ponape': 'Pacific/Pohnpei', 'Pacific/Truk': 'Pacific/Chuuk',
};

/** Names of countries and currencies in the language of the page. */
export function usePlaceNames() {
  const locale = useLocale();
  return useMemo(() => {
    const country = new Intl.DisplayNames(locale, { type: 'region' });
    const currency = new Intl.DisplayNames(locale, { type: 'currency' });
    return { country: (code: string) => country.of(code) ?? code, currency: (code: string) => currency.of(code) ?? code };
  }, [locale]);
}

/** What a new tenant chooses from. */
export function usePlaces(): Record<'countries' | 'currencies' | 'timeZones', Option[]> {
  const locale = useLocale();
  const names = usePlaceNames();
  return useMemo(() => {
    const sorted = (options: Option[]) => options.sort((a, b) => a.label.localeCompare(b.label, locale));
    return {
      countries: sorted(COUNTRIES.map((code) => ({ value: code, label: `${names.country(code)} (${code})` }))),
      currencies: sorted(Intl.supportedValuesOf('currency').map((code) => ({ value: code, label: `${code} · ${names.currency(code)}` }))),
      timeZones: sorted([...new Set(Intl.supportedValuesOf('timeZone').map((name) => RENAMED[name] ?? name))].map((name) => ({ value: name, label: name }))),
    };
  }, [locale, names]);
}
