# Testing

Each acceptance criterion has at least one test with its number in the name. Use the cheapest level that can prove it.

| Level | Proves | Command | Runs |
| --- | --- | --- | --- |
| Backend, real PostgreSQL and RabbitMQ | Rules, permissions, company separation, module boundaries | `cd app-be && ./gradlew test` | Hook, CI |
| Frontend checks | Types, lint, both languages complete, module boundaries | `cd app-fe && pnpm run check` | Hook, CI |
| E2E, stack running | What a user does through the browser | `cd app-testing && pnpm install && pnpm exec playwright install chromium && pnpm run e2e` | By hand, CI |
| E2E of `/system`, against a mock until the backend has the calls | The screens of system administrators | A frontend on port 3001 with `BACKEND_URL=http://localhost:8099`, then `cd app-testing && pnpm run e2e:system` | By hand |
| Load, stack running | Response times | `cd app-testing && pnpm run load:smoke`, or `pnpm run load` | By hand |

`bash scripts/check.sh` runs the first two together. The hook runs only the parts a commit touches.

E2E and load tests leave `E2E-` and `K6-` partners behind. Delete the data and reseed to remove them.

The tests of the shared components and of the grid need a frontend built with `NEXT_PUBLIC_TRIAL=on`, and `TRIAL=on` when they run.
Without it they are skipped, also in CI.

## Not covered

- The whole way from the outbox to an EDI file was checked by hand only. The relay has a test with a real broker.
- No accessibility, security or browser tests beyond Chromium.
