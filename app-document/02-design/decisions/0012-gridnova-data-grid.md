# 0012. gridnova is the data grid, from packed files in the repository

- **Date:** 2026-12-23
- **Status:** Decided by the owner on 2026-12-23: "every data grid uses gridnova". Points 2 to 4 are how that is done

## Context

[ADR 0007](0007-technology-stack.md) left the grid for freight open. Charges are typed, checked and totalled in a table, as in
a spreadsheet. The owner wrote such a grid, gridnova (MIT), with a React component. It is not on npm, and the owner does
not want to publish it yet. Docker, CI and other machines must still be able to install it.

## Decision

1. **gridnova** draws every table, short lists included: `CargoListGrid` to read, `CargoDataGrid` to edit or total.
2. Its two packages are packed with `pnpm pack` and committed in `app-fe/vendor`, with the gridnova commit in the file name.
   `package.json` names them with `file:`. The steps to update are in `app-fe/vendor/README.md`.
3. Screens use `CargoDataGrid` in `src/common/grid`, never gridnova itself; ESLint refuses the import. The wrapper sets the
   colours and the language, and loads the grid when one is first drawn.
4. We ship **the lite entry**, without Excel, PDF, Word, charts, pivot and formula functions. `gridnova-react` asks for the
   full one, so an alias in `next.config.ts` answers with `gridnova-lite.ts`. A screen that needs a module adds it there.

## Sizes

Compressed JavaScript (gzip) of a production build, measured on 2026-12-23.

| | Before | After |
| --- | --- | --- |
| Login page | 183.1 KB | 183.1 KB |
| All files, no screen uses the grid yet | 285.4 KB | 285.4 KB |
| All files, with one test page that uses it | | 562.5 KB |

What a screen with a grid loads on top, once: 264 KB of JavaScript and 23 KB of CSS, and 6.5 KB for Vietnamese. With the
full entry it was 358 KB of JavaScript. Of the 264 KB, 62 KB is `react-dom/server`, which `gridnova-react` imports to
draw icons given as React components.

The packages add 5.2 MB to the repository, and as much again at each update. Two thirds of that is source maps.

## Rejected alternatives

- **Publish to npm now.** The usual way, but the owner does not see a need for a public version yet.
- **`link:` to the gridnova folder.** Works on one machine only, and changes under us while gridnova is being edited.
- **A git dependency.** The packages sit in a workspace and need a build, so every install would build gridnova, and CI
  and Docker would need access to that repository.
- **TanStack Table with TanStack Virtual.** Small, but only the logic: editing, keyboard, clipboard, validation and
  totals would be ours to write, and gridnova already has them.
- **AG Grid Community.** Mature and free, but range selection and Excel export are in the paid edition, and the owner has
  his own grid to use.

## Consequences

- The rows of a list are not in the first HTML, only their data: gridnova draws in the browser. The heading and search are.
- The first list a person opens loads the 264 KB once; the sign-in page does not.

A defect in gridnova is ours to fix there, then to pack again. An alias in the build is one more thing to know.
When gridnova is published, `file:` becomes a version and `vendor` is deleted; screens do not change.
