# Operations

## Backup of the code

Each commit copies the whole history to `~/cargo-pilot-backups` (`CARGO_PILOT_BACKUP_DIR` changes the place). It does
not hold uncommitted work, and it is on the same disk: **push to a remote as well**.

Restore into a new directory: `git clone -b master <file>.bundle cargo-pilot`, then turn on the hooks again.

## Backup of the data

Not built. Local data is seed data and can be made again.

## The database of a new company

The application never creates databases. In `psql`, as the server's administrator:

```sql
CREATE ROLE cargopilot_initech LOGIN PASSWORD '...';
CREATE DATABASE cargopilot_initech OWNER cargopilot_initech;
REVOKE ALL ON DATABASE cargopilot_initech FROM PUBLIC;
```

The last line matters: without it every other company's user can connect to this database.

## Replacing the key of the database passwords

Make a pair, at least 3072 bits, with a new id. Keep the private file readable by the application only.

```sh
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 | openssl pkcs8 -topk8 -nocrypt -outform DER -out 2027a.private.der
openssl pkey -in 2027a.private.der -inform DER -pubout -outform DER -out 2027a.public.der
```

Put both files beside the old ones, set `CATALOG_KEY_ID=2027a` and restart. New passwords use it, and old rows still open
with the old pair. Enter each company's connection again, then remove the old pair when this finds nothing:
`SELECT 1 FROM catalog.tenant_database WHERE key_id <> '2027a'`.

## Replacing the key of the access tokens

Make a pair of 2048 bits or more with a new name, as above, for example `2027a.private.der` and `2027a.public.der`. Nobody is
signed out:

1. Put both files in `JWT_KEY_DIRECTORY` beside the old ones, set `JWT_KEY_ID=2027a` and restart the application. The gateway
   fetches the new key by itself.
2. Delete the old private file at once.
3. After 15 minutes delete the old public file. It is no longer accepted after the next restart.

When the old key was stolen, delete both old files in step 1. Its tokens are then refused by the application at once and by the
gateway within five minutes, and browsers renew theirs unnoticed.

## Errors that users met

The web server writes one JSON object per line. `docker logs cargo-pilot-web-1` shows them: logger `browser` for a report of a browser, `forward` for
a call that failed or was slow, `render` for a page that the server could not draw. The `traceId` finds the backend's lines. Build the image with
`--build-arg APP_VERSION=<commit>` to know which build a line is about; see [the design](../02-design/frontend-errors.md#what-reaches-our-server).

## Problems seen

| Problem | Fix |
| --- | --- |
| Gradle cannot find Java 21 | Set `JAVA_HOME` to a complete JDK 21 |
| The backend stops with "The catalog database cannot be opened", on a volume made before the catalog | The init script runs on an empty volume only. Run it again, in `app-be`; it keeps the data: `docker compose up -d db`, then `docker compose exec db psql -U cargopilot -d postgres -f /docker-entrypoint-initdb.d/init.sql` (in Git Bash the path starts with `//`) |
| One company gets 503 `unavailable` | Its own database cannot be used. The log line "Database of ... is unavailable" says why. It comes back by itself |
| Every call but sign-in gets 503, and signing out too | Redis is down or not reachable. Both recover by themselves |
| Tests cannot find Docker on Engine 29 | Put `api.version=1.44` in `~/.docker-java.properties` |
