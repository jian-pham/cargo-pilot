# 0002. One database per company

- **Date:** 2026-12-23
- **Status:** Accepted (carried over from the first version). The configured list is replaced by [ADR 0009](0009-tenant-catalog.md)

## Decision

Each company has its own PostgreSQL database. The company comes from the signed access token only. A query with no
company fails instead of falling back to a default. Companies are listed in configuration and migrated at startup.

## Rejected alternatives

- **A company column on every table.** One forgotten condition shows one company's data to another.
- **A company header sent by the browser.** A caller could name a company it does not belong to.

## Consequences

Adding a company needs a configuration change and a restart. Each company has its own connection pool, so many
companies need a different approach.
