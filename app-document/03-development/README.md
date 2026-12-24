# Development with AI

The owner decides what is right. AI drafts, builds and checks. Code is written from approved documents only.

| Step | Who | Result |
| --- | --- | --- |
| 1. Business | AI drafts from [the template](../01-business/_template.md), owner answers the open questions | **Owner approves** |
| 2. Design | AI drafts from [the template](../02-design/_template.md), split into tasks | **Owner approves** |
| 3. Build | AI, one task at a time: a failing test for the criterion, then the code | A commit that passes the hook |
| 4. Review | A **new** AI session that sees the documents and the diff, not the building conversation | Findings fixed or answered |
| 5. Accept | Owner tries it on the running app | `Status: Built` |

## Rules

- When building shows a document is wrong, stop, change the document, and ask. They never disagree silently.
- "Done" comes with evidence: the command that ran and its result. What was not checked is said.
- A technical choice that is hard to undo gets a [decision](../02-design/decisions/).
- A bug fix, a wording change or a refactor needs no documents: a test or a clear commit message is enough.

## Commands

Needs Docker, JDK 21, and Node 24 or later.

| Task | Command |
| --- | --- |
| Turn on the git hooks, once per clone | `git config core.hooksPath .githooks` |
| Database, broker and Redis only | `cd app-be && docker compose up -d --wait` |
| Backend | `cd app-be && ./gradlew :app:bootRun --args=--spring.profiles.active=dev` |
| Gateway in front of it, on 8080 | Start the backend with `PORT=8082`, then `cd app-be && ./gradlew :gateway:bootRun --args=--spring.profiles.active=dev` |
| EDI service | `cd app-be && ./gradlew :edi:bootRun` |
| Frontend | `cd app-fe && pnpm install && pnpm run dev` |
| The components, on 6007, and the screens with every state, on 6008 | `cd app-fe && pnpm storybook`, `pnpm storybook:screens` ([ADR 0027](../02-design/decisions/0027-storybook.md)) |

In VS Code the same commands, the tests and the Compose stack are in "Run and Debug" (`.vscode/launch.json`).

Ports: web 3000, backend 8080, EDI 8081 (local runs only), PostgreSQL 5432, RabbitMQ 5672 and 15672,
Redis 6379. In the Compose stack 8080 is the gateway and 8082 the backend, whose Swagger page is there.

Without the gateway the frontend works as well, but a signed-out access token is then accepted until it expires.
