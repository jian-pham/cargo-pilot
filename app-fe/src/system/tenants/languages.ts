import type { Option } from '@/common/form/labelled';
import { LANGUAGE_NAMES } from '@/common/navigation/address';

export const LANGUAGE_OPTIONS: Option[] = Object.entries(LANGUAGE_NAMES).map(([value, label]) => ({ value, label }));
