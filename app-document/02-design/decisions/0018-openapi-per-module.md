# 0018. API documentation split by module

- **Date:** 2026-12-23
- **Status:** The owner asked for the split. The details are a proposal. Built, except the document made in the build.

## Context

One Swagger page with every API becomes slow as they grow, and nobody finds anything in it.

## Decision

1. springdoc makes one OpenAPI document per module, found from the package name, so a new module needs no change.
2. The page loads only the module that is chosen.
3. It is off outside development. The document is made in the build when the frontend needs its types (ADR 0007).
4. It belongs to `app`, the one place that sees every module. In development the address of the backend alone, `/`, leads to it.
5. [API](../api.md) stays the list for people and for load and penetration tests.

## Rejected alternatives

- **One document for all.** What the owner wants to avoid.
- **A documentation page in the gateway.** It would have to know every module.
