import type { ProgramRow } from '@/common/menu/program-tree';
import { keyOf } from '@/common/menu/tree';
import type { MenuNode } from '@/common/menu/types';
import type { Control, Program } from './types';

/** As in the backend (ADR 0025): area, group and screen, and a number for a further version. */
const CODE = /^(?!(?:[A-Z]{3}_){0,2}NEW(?:_|$))[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(?:_0(?:0[2-9]|[1-9]\d))?$/;
const BUTTON = /^[a-z][a-z-]*:[a-z][a-z-]*$/;
const thingOf = (code: string) => code.split(':')[0]!;

/** `newCode` is the code that is typed, until it is saved. A new one stands below the first of `after` that is there. */
export type EditedRow = ProgramRow<Program & { newCode?: string }> & { after?: string[] };
/** One that is not saved yet has a number instead of a code. */
export const isNewProgram = ({ node }: EditedRow) => node.code.startsWith('#');

/**
 * The empty line in which a program is typed, right below the chosen one. It starts with a chosen reserved program as it is, otherwise with
 * the beginning of a code in the chosen area or group. Without a chosen line it stands at the end and below nothing: its code says where it belongs.
 */
export function blankProgram(chosen: EditedRow | undefined, n: number): EditedRow {
  const code = `#${n}`;
  const reserved = chosen?.program?.reserved ? chosen.program : undefined;
  const level = chosen && (chosen.node.kind === 'PROGRAM' ? chosen.node.parentCode : chosen.node.code);
  const newCode = reserved?.code ?? (level && /^[A-Z]{3}(?:_[A-Z]{3})?$/.test(level) ? `${level}_` : '');
  const name = reserved?.name ?? '';
  return {
    node: { kind: 'PROGRAM', code, parentCode: level ?? null, name, names: {}, icon: null, sortOrder: 0, hidden: true, own: true, changed: [], fixed: false, version: null },
    depth: chosen ? Math.min(chosen.depth + (chosen.node.kind === 'PROGRAM' ? 0 : 1), 2) : 0, children: 0, open: false,
    program: { code, newCode, name, active: true, fixed: false, own: true, reserved: false, sold: true, packages: 0, controls: [], version: null },
    after: chosen && [keyOf(chosen.node), ...(chosen.after ?? [])],
  };
}

/** The new lines, the newest first, each at its place among the others. */
export function withNew(rows: EditedRow[], added: EditedRow[]): EditedRow[] {
  const all = [...rows];
  for (const row of added.toReversed()) {
    const at = (row.after ?? []).map((key) => all.findIndex(({ node }) => keyOf(node) === key)).find((found) => found >= 0);
    all.splice(at === undefined ? all.length : at + 1, 0, row);
  }
  return all;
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
