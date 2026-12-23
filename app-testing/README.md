# Tests

`e2e/` holds Playwright tests, `load/` k6. Both need the running stack; commands are in `../app-document/04-testing/README.md`.
k6 runs from its Docker image. Set `BASE_URL` (E2E), `API_URL` and `WEB_URL` (k6) to test another environment.
