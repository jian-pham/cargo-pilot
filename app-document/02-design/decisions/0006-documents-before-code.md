# 0006. Documents before code, and checks that do not rely on trust

- **Date:** 2026-12-23
- **Status:** Accepted

## Context

The owner builds this with AI. AI writes code fast and states wrong assumptions with the same confidence as right ones.
The owner also lost the first version because nobody noticed that a push held no code.

## Decision

1. Documents follow the life of a feature: business, design, development, testing, deployment, operations. The owner
   approves the first two before any code. The steps are in `app-document/03-development/README.md`.
2. Rules that a machine can check are checked by one: `scripts/check.sh` runs in the pre-commit hook and in CI.
3. The hook refuses nested repositories, secrets and private notes.
4. Each commit writes a full copy of the history outside the repository and says how many commits are not on a remote.

## Rejected alternatives

- **A framework such as Spec Kit or BMAD.** The same idea with many more files and roles than one owner needs.
- **One spec file per feature holding everything.** Shorter, but it mixes what the owner must judge with technical detail.
- **Prompting without documents.** Fastest for a throwaway. Here decisions would live only in a chat that ends.
- **Several AI agents building at once.** Worth it when modules are independent; now they would edit the same files.

## Consequences

The local copy is on the same physical disk as the repository. It covers a bad command or a deleted folder, **not a dead
disk**. Only a remote does, so every commit is pushed. CI runs there on each push to `master`.
