import type { ProgramRow } from '@/common/menu/program-tree';
import type { MenuNode } from '@/common/menu/types';
import type { Control, NewProgram, Program } from './types';

/** As in the backend (ADR 0025): area, group and screen, and a number for a further version. */
const CODE = /^(?!(?:[A-Z]{3}_){0,2}NEW(?:_|$))[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(?:_0(?:0[2-9]|[1-9]\d))?$/;
const BUTTON = /^[a-z][a-z-]*:[a-z][a-z-]*$/;
const thingOf = (code: string) => code.split(':')[0]!;

/** What a new program starts with: a chosen reserved one as it is, otherwise the beginning of a code in the chosen area or group. */
export function proposalFor(row: ProgramRow<Program> | undefined): NewProgram {
  if (row?.program?.reserved) return { code: row.program.code, name: row.program.name, names: row.program.names, controls: [] };
  const level = row && (row.node.kind === 'PROGRAM' ? row.node.parentCode : row.node.code);
  return { code: level && /^[A-Z]{3}(?:_[A-Z]{3})?$/.test(level) ? `${level}_` : '', name: '', names: {}, controls: [] };
}

/** A key of `fieldErrors`. The backend checks the same again. */
export function wrongProgramCode(code: string, programs: Program[], nodes: MenuNode[]): string | undefined {
  if (!code.trim()) return 'NotBlank';
  if (!CODE.test(code)) return 'programCode';
  if (programs.some((program) => program.code === code && !program.reserved)) return 'codeUsed';
  return nodes.length > 0 && !nodes.some((node) => node.kind === 'GROUP' && node.code === code.slice(0, 7)) ? 'programGroup' : undefined;
}

export function wrongButtonCode(controls: Control[], at: number, others: Program[]): string | undefined {
  const code = controls[at]!.code;
  if (!code.trim()) return 'NotBlank';
  if (!BUTTON.test(code)) return 'buttonCode';
  if (controls.some((other, i) => i < at && other.code === code) || others.some((program) => program.controls.some((other) => other.code === code))) return 'codeUsed';
  return thingOf(code) === thingOf(controls[0]!.code) ? undefined : 'buttonThing';
}

/** Whoever has any button of a screen also opens it, so there must be the one that opens. */
export const lacksRead = (controls: Control[]) => controls.length > 0 && !controls.some(({ code }) => code === `${thingOf(controls[0]!.code)}:read`);

/** The next button to type: first the one that opens the screen, then the beginning of a code beside it. */
export const nextButton = (controls: Control[], program: string, openName: string): Control => (controls.length === 0
  ? { code: `${program.split('_')[2]?.toLowerCase() ?? ''}:read`, name: openName, names: {} }
  : { code: `${thingOf(controls[0]!.code)}:`, name: '', names: {} });
