import type { Backend, Call } from '../../.storybook/screens/backend';
import type { AnyOption, ColumnsOption, LabelOption, Option, OptionSubject, Texts } from '@/modules/platform/options/types';
import type { Settings } from '@/common/settings/types';
import { ADMINISTRATION, ADMINISTRATOR, OPTIONS } from './administration';
import { COLUMNS, ok } from './data';
import { BACKEND as LOCATIONS } from './locations';

/** Our names, as both sides of the application have them. */
const NAMES: Record<string, Record<string, Texts>> = {
  MDM_CMP_PTN: {
    code: { en: 'Code', vi: 'Mã' }, name: { en: 'Name', vi: 'Tên' }, partnerGroup: { en: 'Partner group', vi: 'Nhóm đối tác' }, taxId: { en: 'Tax ID', vi: 'Mã số thuế' },
    email: { en: 'Email', vi: 'Email' }, status: { en: 'Status', vi: 'Trạng thái' }, address: { en: 'Address', vi: 'Địa chỉ' },
  },
  MDM_LOC_LCN: {
    code: { en: 'Code', vi: 'Mã' }, name: { en: 'Name', vi: 'Tên' }, country: { en: 'Country', vi: 'Quốc gia' }, kinds: { en: 'Kinds', vi: 'Loại' },
    timeZone: { en: 'Time zone', vi: 'Múi giờ' }, status: { en: 'Status', vi: 'Trạng thái' },
  },
};
/** By place and name, what the company set. */
type Kept = Record<string, { value: unknown; locked: boolean }>;
export const setup: { kept: Kept } = { kept: {} };

const keptAt = (place: string, name: string) => setup.kept[`${place} ${name}`];
const nameOf = (place: string, field: string) => {
  const ours = NAMES[place]![field]!.en!;
  const own = (keptAt(place, `label.${field}`)?.value as Texts | undefined)?.en;
  return own ? `${own} (${ours})` : ours;
};
const columnsOf = (place: string) => Object.keys(NAMES[place]!).filter((name) => name !== 'address');

function optionsOf(place: string): AnyOption[] {
  const base = { help: '', choices: null, screens: [] };
  const columns: ColumnsOption = {
    ...base, name: 'columns', type: 'columns', label: 'Columns', initial: columnsOf(place).map((name) => ({ name, width: null, hidden: false })),
    value: (keptAt(place, 'columns')?.value ?? null) as ColumnsOption['value'], locked: keptAt(place, 'columns')?.locked ?? false,
    columns: columnsOf(place).map((name) => ({ name, label: nameOf(place, name), fixed: name === 'code' })),
  };
  const labels = Object.entries(NAMES[place]!).map(([field, initial]): LabelOption =>
    ({ ...base, name: `label.${field}`, type: 'label', label: `Name of ${nameOf(place, field)}`, max: 60, initial, value: (keptAt(place, `label.${field}`)?.value ?? null) as Texts | null }));
  const choices = (OPTIONS.find((subject) => subject.place === place)!.options as Option[]).map((option) =>
    ({ ...option, label: nameOf(place, option.name.split('.')[1]!), value: (keptAt(place, option.name)?.value ?? null) as Option['value'] }));
  return [...choices, columns, ...labels];
}

/** The answers of the design (02-design/screen-setup.md), which follow what is set. */
const subjects = (): OptionSubject[] => OPTIONS.map((subject) => (NAMES[subject.place] ? { ...subject, options: optionsOf(subject.place) } : subject));
function settingsOf(place: string): Settings {
  const options = optionsOf(place);
  const { value, initial, locked } = options.find((option): option is ColumnsOption => option.type === 'columns')!;
  return {
    ...COLUMNS, place, choices: place === COLUMNS.place ? COLUMNS.choices : {}, columnsLocked: locked, columns: (value ?? initial).map((column) => ({ ...column, fixed: column.name === 'code' })),
    values: Object.fromEntries(options.filter(({ name }) => name.startsWith('field.')).map((option) => [option.name, option.value ?? option.initial])),
    labels: Object.fromEntries(options.flatMap((option) => (option.type === 'label' && option.value?.en ? [[option.name.slice('label.'.length), option.value.en]] : []))),
  };
}
const changes = (place: string): Backend => Object.fromEntries(optionsOf(place).flatMap(({ name }) => [
  [`PUT /options/${place}/${name}`, ({ body }: Call) => { setup.kept = { ...setup.kept, [`${place} ${name}`]: { value: body.value, locked: body.locked === true } }; return ok(null); }],
  [`DELETE /options/${place}/${name}`, () => { setup.kept = Object.fromEntries(Object.entries(setup.kept).filter(([key]) => key !== `${place} ${name}`)); return ok(null); }],
]));

const LOCATION = { code: 'MDM_LOC_LCN', name: 'Locations', area: { code: 'MDM', name: 'Master data' }, group: { code: 'LOC', name: 'Places' },
  controls: [{ code: 'location:read', name: 'Open' }, { code: 'location:write', name: 'Save' }] };
/** A company whose administrator sets up the two screens. */
export const SETUP: Backend = {
  ...LOCATIONS,
  ...ADMINISTRATION,
  'GET /context': ok({ ...ADMINISTRATOR, programs: [...ADMINISTRATOR.programs, LOCATION] }),
  'GET /options': () => ok(subjects()),
  'GET /settings/MDM_CMP_PTN': () => ok(settingsOf('MDM_CMP_PTN')),
  'GET /settings/MDM_LOC_LCN': () => ok(settingsOf('MDM_LOC_LCN')),
  ...changes('MDM_CMP_PTN'),
  ...changes('MDM_LOC_LCN'),
};
