'use client';
import { useTranslations } from 'next-intl';
import { newGroup } from '../button-settings';
import type { ButtonPart } from '../useButtonsForm';
import { Chosen } from '../../components/Chosen';

const NEW_GROUP = '#new';
const NO_GROUP = '#none';

/** The group of a button: none, one that is there, or a new one. */
export function ButtonGroupInput({ at, values: { groups, buttons }, put, refused }: ButtonPart) {
  const t = useTranslations('programButtons');
  const button = buttons[at]!;
  /** A group stands in one place. One without another button can go anywhere. */
  const fitting = groups.filter(({ id }) => id === button.group || buttons.every((one, i) => i === at || one.group !== id || one.place === button.place));
  const choose = (value: string) => {
    if (value !== NEW_GROUP) return put({ group: value === NO_GROUP ? '' : value });
    const made = newGroup(groups);
    put({ group: made.id }, { groups: [...groups, made] });
  };
  return (
    <Chosen label={t('group')} testId="field-group" value={button.group || NO_GROUP} error={refused(`buttons[${at}].group`)} onChange={choose}
      options={[{ value: NO_GROUP, label: t('noGroup') }, ...fitting.map(({ id, name }) => ({ value: id, label: name || t('unnamed') })), { value: NEW_GROUP, label: t('newGroup') }]} />
  );
}
