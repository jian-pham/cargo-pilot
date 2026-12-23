# Cargo Pilot

A small freight forwarding system, built to practise owning a whole project. **Status: skeleton.** Sign-in, companies,
permissions, tabs, server rendering and one screen (trade partners) work through every layer. Shipment, freight,
invoice, printing and EDI content are not built.

| Directory | Contents |
| --- | --- |
| `app-be/` | Spring Boot modular monolith: `common`, `modules/*`, `app` runs them; `edi` and `gateway` are separate services |
| `app-fe/` | Next.js, server rendered |
| `app-testing/` | Playwright E2E and k6 load tests |
| `app-document/` | Business, design, development, testing, deployment, operations |
| `deploy/` | Compose file that runs the whole stack on one machine |

```bash
cd deploy && docker compose up -d --build --wait
```

Open <http://localhost:3000>: company `acme` or `globex`, login `admin`, `ops`, `acc` or `viewer`, password `cargopilot`.
More in [the documentation](app-document/README.md).
