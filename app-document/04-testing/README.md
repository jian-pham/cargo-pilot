# Testing

Each acceptance criterion has at least one test with its number in the name. Use the cheapest level that can prove it.

| Level | Proves | Command | Runs |
| --- | --- | --- | --- |
| Documents against code | Each built screen has a design and a story; lists the criteria that no test names | `node scripts/spec-check.mjs` | Hook, CI |
| Backend, real PostgreSQL and RabbitMQ | Rules, permissions, company separation, module boundaries | `cd app-be && ./gradlew test` | Hook, CI |
| Frontend checks | Types, lint, both languages complete, module boundaries | `cd app-fe && pnpm run check` | Hook, CI |
| E2E, stack running | What a user does through the browser | `cd app-testing && pnpm install && pnpm exec playwright install chromium && pnpm run e2e` | By hand, CI |
| E2E of `/system`, stack running | The screens of system administrators | `cd app-testing && SYSTEM_URL=http://localhost:3000 SYSTEM_DB_CONTAINER=cargo-pilot-db-1 pnpm run e2e:system` | By hand |
| Load, on a stack of its own | Response times, and that companies stay apart under load | `cd app-testing && pnpm run load:up`, then `pnpm run load:smoke` or another of [round 1](load-round-1.md) | By hand; smoke also in CI |

`MEASURE=save ./gradlew :app:test --tests '*SaveCostTest' --rerun` in `app-be` measures one save and writes `app/build/tmp/save-cost.txt`.
Compare two versions on one machine, one after the other.

The plan for load on both sides is [round 1](load-round-1.md), run on 2026-12-24, with its results.

`bash scripts/check.sh` runs the first three together. The hook runs the first on every commit, and the backend and the frontend when a commit
touches them. The first is no proof that a test is right, only that one carries the number. Write the feature before a number where the
file does not make it clear: `users AC-3`. The calls are compared with `api.md` by `ApiListTest`. The pages of `/system` have no
Storybook yet, so only their design is asked for.

E2E tests leave `E2E-` partners behind. Delete the data and reseed to remove them. Load tests have a stack of their own; `load:down` removes it.

The tests of `/system` leave customers, tenants and databases behind, so run them on a stack that may be thrown away. The container
is where they make the database of a tenant. Without `SYSTEM_DB_CONTAINER` they expect the mock: a frontend with
`BACKEND_URL=http://localhost:8099`, its address in `SYSTEM_URL`.

On the real backend, use a stack with empty volumes. With the records of many runs the lists get too long for the tests, and a test that fails halfway leaves the standard menu changed,
which every company of that stack then sees.

`failures.spec.ts` reads the log of the web server: that of the container `cargo-pilot-web-1`, of another in `WEB_CONTAINER`, or of a file in
`WEB_LOG`. With another `BASE_URL` or `SYSTEM_URL` and neither of them, only that part is skipped.

The tests of the shared components and of the grid need a frontend built with `NEXT_PUBLIC_TRIAL=on`, and `TRIAL=on` when they run.
Without it they are skipped, also in CI.

## Known problem

In GitHub's CI the job `parts (backend)` has failed on every push to `master` since `4ad51dd` (seen on 2026-12-24), while the same tests
pass on the developer's machine. The cause is not known: the log can be read only when signed in to GitHub. `frontend` and `e2e` pass.

## Not covered

- The whole way from the outbox to an EDI file was checked by hand only. The relay has a test with a real broker.
- No accessibility, security or browser tests beyond Chromium.
