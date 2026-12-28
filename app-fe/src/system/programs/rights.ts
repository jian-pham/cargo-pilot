import { tidyNames } from '@/common/menu/names';
import type { Control, Program } from './types';

const BUTTON = /^[a-z][a-z-]*:[a-z][a-z-]*$/;
const thingOf = (code: string) => code.split(':')[0]!;

/** What is wrong with the code of a right. `others` are the other programs: a code belongs to one only. */
export function wrongControl(controls: Control[], at: number, others: Program[]): string | undefined {
  const code = controls[at]!.code.trim();
  if (!code) return 'NotBlank';
  if (!BUTTON.test(code)) return 'buttonCode';
  if (controls.some((other, i) => i < at && other.code === code) || others.some((program) => program.buttons.some((other) => other.code === code))) return 'codeUsed';
  return thingOf(code) === thingOf(controls[0]!.code) ? undefined : 'buttonThing';
}

/** As they are sent. */
export const tidyControls = (controls: Control[]): Control[] => controls.map(({ code, name, names }) => ({ code: code.trim(), name: name.trim(), names: tidyNames(names) }));

/** The next right to type: first the one that opens the screen, then the beginning of a code beside it. */
export const nextControl = (controls: Control[], program: string, openName: string): Control => (controls.length === 0
  ? { code: `${program.split('_')[2]?.toLowerCase() ?? ''}:read`, name: openName, names: {} }
  : { code: `${thingOf(controls[0]!.code)}:`, name: '', names: {} });
