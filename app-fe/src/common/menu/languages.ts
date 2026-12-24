import { LANGUAGE_NAMES, LANGUAGES } from '@/common/navigation/address';

/** The languages in which a name can be written, the usual one of the main name first. The only place that says which: a list from the backend replaces it here. */
const NAME_LANGUAGES = LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }));
export const useNameLanguages = (): { value: string; label: string }[] => NAME_LANGUAGES;
