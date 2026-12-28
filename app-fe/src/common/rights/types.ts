/** One thing that can be allowed on a screen, and whether the role has it. */
export type RoleControl = { code: string; name: string; programCode: string | null; programName: string | null; given: boolean;
  /** Another button of the screen needs the same right: without this one, only the button is gone. */
  shared?: boolean };

type Level = { code: string; name: string };
/** The two levels of the menu above a screen. */
export type Place = { area: Level; group: Level };
/** By the code of the screen. One that is not in it stands below no level. */
export type Places = ReadonlyMap<string, Place>;
