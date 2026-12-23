# 0011. How the frontend calls the backend, and what its components are built on

- **Date:** 2026-12-23
- **Status:** Accepted. The calls are built; no shadcn/ui component is installed yet.

## Context

[ADR 0007](0007-technology-stack.md) chose TanStack Query, TanStack Form and shadcn/ui. It did not say how a call is made
or which library sits under shadcn/ui. With one feature, each component built its own query and handled errors its own way.

## Decision

1. **axios** makes the browser's calls. One instance in `src/common/api` attaches the token, renews it once after a 401,
   and turns every refusal into an `ApiFailure`. Signing in and renewing use axios without those steps.
2. **The Next server keeps `fetch`**, for rendering and for forwarding `/api`: it streams, and Next builds on it.
3. **Components call hooks, never `api`.** Each feature has a `hooks.ts` made with TanStack Query.
4. **shadcn/ui on Base UI**, added one component at a time when a screen needs it.
5. **lucide-react** is the only icon set, chosen by the owner. shadcn/ui components are written with it, and only the icons that are
   used reach the browser. Logos and drawings are our own, in `src/common/art`. ESLint refuses an `svg` anywhere else.
6. **Inter** is the typeface, through `next/font`. The sizes and weights are a short fixed list in `app/globals.css`.

The shapes and the files are described in [Frontend](../frontend.md).

## Rejected alternatives

- **`fetch` in the browser too.** It worked and weighs nothing. axios adds about 21 KB of compressed JavaScript over all
  pages (264 to 285 KB); the owner prefers its interceptors.
- **shadcn/ui on Radix.** Still supported, and one published comparison measures it as smaller. New shadcn/ui projects
  start on Base UI since July 2026. We have not measured either in this application.
- **Mantine or another packaged suite.** Rejected in ADR 0007: its own styling beside Tailwind.
- **Icons drawn by hand, or a second set.** Line weights and sizes drift apart, and the same action gets two pictures.
- **The device's own font.** Weighs nothing, but Windows, Mac and Linux then differ in width, and columns with them.
- **Font files in the repository.** Builds without the internet, but installing packages needs it anyway.

## Consequences

Types are still written by hand and can drift from the backend until they are generated (ADR 0007).
Open: the size of Base UI in this application is measured when the first component is added.
