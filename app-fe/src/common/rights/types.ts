/** One thing that can be allowed on a screen, and whether the role has it. */
export type RoleControl = { code: string; name: string; programCode: string | null; programName: string | null; given: boolean;
  /** Another button of the screen needs the same right: without this one, only the button is gone. */
  shared?: boolean };
