import type { Option } from '@/common/form/labelled';
import { required } from '@/common/form/validators';

/** A UN/LOCODE, or a company's own place (rule 2 of 01-business/locations.md). The backend has the same form. */
const FORM = /^(?:[A-Z]{2}[A-Z2-9]{3}|X-[A-Z0-9]{2,8})$/;
export const locationCode = ({ value }: { value: string }) => required({ value }) ?? (FORM.test(value) ? undefined : 'locationCode');

export const isOwn = (code: string) => code.startsWith('X-');

/** The country that a UN/LOCODE begins with, or null while the code names none. */
export const countryOf = (code: string, countries: Option[]) =>
  countries.find(({ value }) => !isOwn(code) && value === code.slice(0, 2))?.value ?? null;
