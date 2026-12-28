import type { Moment } from '@/common/api/moment';
import type { Condition, Otherwise, Place, Style } from '@/common/buttons/types';
import type { Named } from '@/common/menu/names';

/** What can be done on the screen. `code` is the right to it, such as `invoice:write`. */
export type Control = Named & { code: string };
/** `fixed` cannot be turned off: the screens of administration. */
export type Program = {
  /** It never changes. `alias` is what a system administrator typed instead, and everyone reads (ADR 0033). */
  code: string; alias?: string | null;
  /** The main one. The standard menu may call it otherwise, also in other languages. */
  name: string; active: boolean; fixed: boolean;
  /** In packages. Any other belongs to every company. */
  sold: boolean;
  /** What the address shows instead of the code, such as `partners`. */
  url: string | null;
  /** How many packages have it. */
  packages: number;
  /** Added by a system administrator, not by a release. Only such a one can be deleted, and get other rights. */
  own?: boolean;
  /** The product keeps this code for a screen that is not built. It is only read, until it is added. */
  reserved?: boolean;
  /** The plain rights, such as opening the screen. */
  controls: Control[];
  /** All that a role can be given: the rights, and every button that was set for the screen. */
  buttons: Control[];
  /** Null for a reserved one. */
  version: number | null;
};

/** What the table of programs sends. In `changed`, what is left out stays as it is. An empty `url` takes it away. */
export type ProgramChanges = {
  added: (Pick<Program, 'code' | 'name'> & { url: string })[];
  changed: (Pick<Program, 'code' | 'version'> & Partial<Pick<Program, 'name' | 'active'>> & { newCode?: string; url?: string })[];
  deleted: Pick<Program, 'code' | 'version'>[];
};

/** Of a record, to ask in a condition. Without `values` it is any text. */
export type AskedField = { name: string; values: string[] };

/** `id` is unique on its screen. `group` is the id of a group or empty, `icon` a name or `none`. */
export type ButtonValues = Named & {
  id: string; function: string; target: string; icon: string; style: Style; place: Place; group: string; shown: boolean;
  conditions: Condition[]; otherwise: Otherwise; reason: string; reasons: Named['names'];
};
export type ButtonGroup = Named & { id: string; menu: boolean };
/** What can be set for the buttons of one program, and what its page offers for them. */
export type ProgramButtons = {
  code: string; version: number; controls: Control[];
  /** Where its page draws buttons. None when this version has no such page. */
  places: Place[];
  fields: AskedField[];
  functions: { name: string; places: Place[] }[];
  groups: ButtonGroup[];
  /** `code` is what roles are given, `standard` how the page brings it: null for one that was added. */
  buttons: { code: string; missing: boolean; values: ButtonValues; standard: ButtonValues | null }[];
};
/** What the form holds. */
export type Settings = { controls: Control[]; groups: ButtonGroup[]; buttons: ButtonValues[] };

/** In the order in which they run (02-design/logic.md). */
export const ACTIONS = ['FILL', 'REFUSE', 'WARN'] as const;
export type Action = (typeof ACTIONS)[number];
export const STATES = ['ON', 'OFF', 'DRAFT'] as const;

/** As the backend has it. `companies` is null for all of them, `value` is for filling in, and `message` for the other two. */
export type Rule = {
  id: number | null; name: string; state: (typeof STATES)[number]; companies: string[] | null; conditions: Condition[]; action: Action; field: string;
  value: string | null; message: string | null; messages: Named['names'];
};
export type RuleField = AskedField & { fill: boolean };
/** The rules of one program, and what its record offers for them. `setAt`: the program whose rules count here, when that is another one. */
export type ProgramRules = { code: string; number: number; setAt: string | null; fields: RuleField[]; rules: { missing: boolean; rule: Rule }[] };
/** `rule` as it was from then on, or null when it was deleted. */
export type RuleVersion = { number: number; time: Moment; by: string; rule: Rule | null };
export type Trial = { rule: Rule; before: Record<string, string> | null; now: Record<string, string> };
export type TrialAnswer = { met: boolean; value: string | null; message: string | null };

/** What the form holds: every box has a text, and the choice between all companies and some is a field of its own. */
export type RuleValues = Omit<Rule, 'companies' | 'value' | 'message'> & { scope: 'ALL' | 'SOME'; companies: string[]; value: string; message: string };
