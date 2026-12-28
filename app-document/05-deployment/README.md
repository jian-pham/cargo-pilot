# Deployment

**There is no deployed environment.** `deploy/docker-compose.yml` runs the whole product on one machine, with known passwords
and seed data. It is for demos and tests.

| Task | Command, in `deploy/` |
| --- | --- |
| Build and start | `docker compose up -d --build --wait` |
| Stop | `docker compose down` |
| Delete all data and reseed | `docker compose down -v` |

## Settings outside the `dev` profile

The application does not start without these. There is no default, on purpose.

| Variable | Meaning |
| --- | --- |
| `CATALOG_DB_URL`, `CATALOG_DB_USER`, `CATALOG_DB_PASSWORD` | The catalog's connection, such as `jdbc:postgresql://host:5432/cargopilot_catalog` |
| `CATALOG_KEY_ID` | The key pair that encrypts new database passwords |
| `CATALOG_KEY_DIRECTORY` | Where the pairs are. Default `config/tenant-db-keys`. Losing the private file means entering every password again |
| `JWT_KEY_ID` | The key pair that signs access tokens |
| `JWT_KEY_DIRECTORY` | Where the pairs are. Default `config/jwt` |
| `PUBLIC_URL` | The address where people open the frontend, such as `https://app.example`. Links to choose a password lead there |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Of the application and the gateway, and the same for both. Default `localhost`, 6379, none |

The gateway needs `BACKEND_URL`, the application's address; the web server's `BACKEND_URL` is the gateway's. Without `JWKS_URL`
the gateway fetches the public keys from `BACKEND_URL`. Only the gateway's port may be reachable from outside.

## Needed before a real environment

- [ ] Choose where it runs, and write that decision
- [ ] HTTPS, and a Content-Security-Policy (ADR 0003: scripts can read the tokens)
- [ ] Passwords from a secret store, and no `dev` profile
- [ ] A signing key pair kept outside the container: now a new container makes a new pair and signs everyone out
- [ ] A way to add the first company: the catalog has no API yet (ADR 0009)
- [ ] The database key pair kept outside the container as well, and backed up apart from the databases
- [x] First system administrator: start the application once with `--create-administrator=<login>`. See [below](#the-first-system-administrator)
- [ ] Daily database backup, with a restore that was tried
- [ ] Images tagged by commit, so going back is starting the previous tag. Migrations only add, so old code still runs
- [ ] Logs and an alert when health fails

## The first system administrator

```sh
docker compose run --rm --no-deps app --create-administrator=anna
```

It prints a link on the screen of the operator, where Anna chooses a password, and ends without serving anybody. It needs the database and Redis, and opens no port, so it can run beside the application.
`--rm` matters: Docker would keep the output of the container, with the link in it.

- With a new login it is refused while an active administrator exists: they add others at `/system`.
- With a login that exists it makes a new link, for one who lost the password. Their sessions end. An inactive one is refused.
- Both are in the log of `/system`, made by `system`. A refusal ends with exit code 1.
