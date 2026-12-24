# Tests

`e2e/` holds Playwright tests, which need the running stack. `load/` holds k6 and starts a stack of its own. Commands are in `../app-document/04-testing/README.md`.
k6 runs from its Docker image. Set `BASE_URL` to run E2E against another environment.
