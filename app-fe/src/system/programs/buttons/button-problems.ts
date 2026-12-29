import { OPEN_PROGRAM } from '@/common/buttons/types';
import { takesValues } from '../conditions';
import { wrongControl } from '../rights';
import type { ButtonValues, Control, Program, Settings } from '../types';

const ID = /^[a-z][a-z-]{0,29}$/;

/** Keys of `fieldErrors` by the name of the field. */
type Wrong = Record<string, string | undefined>;

function wrongInControls(controls: Control[], others: Program[]): Wrong {
  const wrong: Wrong = {};
  controls.forEach((control, i) => {
    wrong[`controls[${i}].code`] = wrongControl(controls, i, others);
    wrong[`controls[${i}].name`] = control.name.trim() ? undefined : 'NotBlank';
  });
  const plain = controls.map(({ code }) => code.split(':')[1]);
  if (controls.length > 0 && !plain.includes('read')) wrong.controls = 'buttonRead';
  return wrong;
}

/** Above a list there is no record, so there is nothing to ask about one. */
function wrongInConditions({ place, otherwise, conditions, reason }: ButtonValues, field: string): Wrong {
  const wrong: Wrong = {};
  if (place === 'LIST') return wrong;
  if (otherwise === 'GREY' && conditions.length > 0 && !reason.trim()) wrong[`${field}.reason`] = 'NotBlank';
  conditions.forEach(({ field: asked, comparison, values }, at) => {
    if (!asked) wrong[`${field}.conditions[${at}].field`] = 'NotBlank';
    if (takesValues(comparison) && !values.some((value) => value.trim())) wrong[`${field}.conditions[${at}].values`] = 'NotBlank';
  });
  return wrong;
}

/** `before` are the buttons before it: of two that cannot both be, the later one is wrong. */
function wrongInButton(button: ButtonValues, before: ButtonValues[], field: string): Wrong {
  const wrong: Wrong = {};
  const id = button.id.trim();
  // The buttons of the page have a right of the same name, so only one that was added is compared with the rights: the backend does it.
  wrong[`${field}.id`] = !id ? 'NotBlank' : !ID.test(id) ? 'buttonId' : before.some((other) => other.id.trim() === id) ? 'codeUsed' : undefined;
  if (!button.name.trim()) wrong[`${field}.name`] = 'NotBlank';
  if (button.function === OPEN_PROGRAM && !button.target) wrong[`${field}.target`] = 'NotBlank';
  if (button.style === 'MAIN' && button.shown && before.some((other) => other.style === 'MAIN' && other.shown && other.place === button.place)) wrong[`${field}.style`] = 'oneMain';
  return { ...wrong, ...wrongInConditions(button, field) };
}

/** What is wrong, by the name of the field: keys of `fieldErrors`. The backend checks the same again, and more. */
export function problemsOf({ controls, groups, buttons }: Settings, others: Program[]): Record<string, string> {
  const wrong = wrongInControls(controls, others);
  groups.forEach((group, i) => { if (buttons.some((button) => button.group === group.id) && !group.name.trim()) wrong[`groups[${i}].name`] = 'NotBlank'; });
  buttons.forEach((button, i) => { Object.assign(wrong, wrongInButton(button, buttons.slice(0, i), `buttons[${i}]`)); });
  return Object.fromEntries(Object.entries(wrong).filter((one): one is [string, string] => one[1] !== undefined));
}
