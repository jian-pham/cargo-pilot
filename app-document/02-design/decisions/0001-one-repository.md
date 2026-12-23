# 0001. One repository

- **Date:** 2026-12-23
- **Status:** Accepted, to be confirmed by the owner

## Context

The first version had four repositories inside a parent one. None of the four had a remote. The parent was pushed, but
git stores a nested repository as a commit id only, so the push looked complete and held no code. A disk was then
recreated, and the code was gone.

## Decision

Backend, frontend, tests and documents are plain directories of one repository, `cargo-pilot`. Company code never
enters it.

## Rejected alternatives

- **Four repositories again.** Independent histories, but nothing here is released independently, a contract change
  needs two commits that can drift, and one forgotten remote loses a repository.
- **Submodules.** Keep the failure above possible and add steps to every change.

## Consequences

`git subtree split` can still extract a directory with its history if a part ever needs its own life.
