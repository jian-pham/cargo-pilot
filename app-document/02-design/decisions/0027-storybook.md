# 0027. Designs are kept in Storybook

- **Date:** 2026-12-23
- **Status:** Accepted by the owner. Built.

## Context

A design needs a place where it is kept, seen again and compared, without a paid tool. The components were visible only on the trial
page of the running application, and the states of a screen (empty, loading, refused, read only) only by causing them.

## Decision

1. **The code is the design.** Storybook draws the real components and screens; git keeps the versions.
2. **Two Storybooks**, because they answer different questions and need a different setup:

   | Command in `app-fe` | Address | What it shows |
   | --- | --- | --- |
   | `pnpm storybook` | http://localhost:6007 | Colours, text, and every shared component |
   | `pnpm storybook:screens` | http://localhost:6008 | Each screen inside the frame, one story for each state |

3. **No backend.** The screens get the answers written in `stories/screens/data.ts`; a story replaces those it is about.
4. **The grid has only what this application uses.** The rest is in gridnova's own Storybook, which appears in the menu of ours while
   it runs at http://localhost:6006.
5. Stories are in `app-fe/stories`, not beside the components: `common/ui` stays as shadcn/ui writes it.

## Rejected alternatives

- **Figma.** The owner does not use it; what is drawn there has to be built again.
- **Penpot on this computer.** Free, but eight containers, and a second copy of every component.
- **One Storybook for both.** Screens replace the backend, the address and the open tabs, which plain components must not notice.

## Consequences

- A new shared component gets a story, and a new screen gets one for each of its states. `scripts/spec-check.mjs` refuses a screen of the
  tenants' site without any story.
- The answers in `data.ts` are written by hand and can drift from the backend. The type check catches only the shapes we typed.
- `progress`, `breadcrumb`, `CopyField` and `DetailList` were added at the owner's request before a screen uses them, an exception to
  ADR 0011, point 4. They are meant for [administration](../administration-screens.md).
- `pnpm run check` checks the types and the lint of the stories. Nothing opens them automatically yet.
