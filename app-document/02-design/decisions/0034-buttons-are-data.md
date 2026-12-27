# 0034. The buttons of a screen are data, their functions are source

- **Status:** Accepted, 2026-12-27. The owner decided that a button calls declared functions only, and that Programs and the roles share the work.
- Design: [Buttons of a program](../buttons.md)

## Context

The owner wants to set the buttons of a screen without a developer: which there are, what they call, how they look, when they can be pressed, and which role has them.

## Decision

1. A page declares in the backend which functions it has, with the rights that their calls need, where buttons can stand, and which fields a condition can ask.
2. The system administrator sets buttons from that. A function is chosen, never typed.
3. What is set is one `jsonb` value of the program, and holds only what differs from the release.
4. A role is given buttons. The rights of their calls follow from them.

## Rejected alternatives

- **A name of a function or an address, typed freely.** A mistake shows only when somebody presses the button, and nobody could say which rights it needs.
- **Scripts in the database.** That is a language of our own to secure, test and keep. Logic without a release is a question of its own: [draft](../../01-business/logic-without-release.md).
- **A table for buttons and one for conditions.** They are never asked for apart, and each save would need its own way to compare versions and to log.
- **Declaring the functions in the frontend.** The backend must refuse what is not declared, and must know the rights.

## Consequences

- A new function is a release: a line in `page-buttons/<module>.yml`, its code in the page, and its text.
- Two buttons whose functions need the same right are shown apart, but their calls are not refused apart. The table of rights marks them.
- A setting may outlive its function. Such a button is not drawn, and the screen marks it.
