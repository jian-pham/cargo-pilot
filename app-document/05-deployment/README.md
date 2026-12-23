# Deployment

**There is no deployed environment.** `deploy/docker-compose.yml` runs the whole product on one machine, with known passwords
and seed data. It is for demos and tests.

| Task | Command, in `deploy/` |
| --- | --- |
| Build and start | `docker compose up -d --build --wait` |
| Stop | `docker compose down` |
| Delete all data and reseed | `docker compose down -v` |

## Needed before a real environment

- [ ] Choose where it runs, and write that decision
- [ ] HTTPS, and a Content-Security-Policy (ADR 0003: scripts can read the tokens)
- [ ] Passwords from a secret store, and no `dev` profile
- [ ] A signing key pair kept outside the container: now a new container makes a new pair and signs everyone out
- [ ] First administrator account: users come only from the development seed
- [ ] Daily database backup, with a restore that was tried
- [ ] Images tagged by commit, so going back is starting the previous tag. Migrations only add, so old code still runs
- [ ] Logs and an alert when health fails
