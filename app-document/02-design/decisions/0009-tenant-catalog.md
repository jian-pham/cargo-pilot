# 0009. A catalog database that knows every company

- **Date:** 2026-12-23
- **Status:** Accepted: on 2026-12-23 the owner asked to build it. Being built. Replaces the configured company list of ADR 0002.

## Context

Each company keeps its own database (ADR 0002), but the list of companies, with one shared database user and password,
is in the application's configuration. Adding a company needs a deployment, and nobody administers the companies.

## Decision

1. **One catalog database**, `cargopilot_catalog`, for system administrators. It holds customers, their companies
   (tenants), the connection of each tenant's database, programs, packages, subscriptions, the system administrators, and a
   log of what they did. The rules are in [their file](../../01-business/tenants-and-subscriptions.md). It holds no business data.
2. **Company databases stay separate**, each with its own database user, so one leaked password opens one company.
3. **Connection passwords are encrypted, not hashed.** The application must send the real password to PostgreSQL, and a
   hash cannot be turned back. The public key encrypts (RSA-OAEP, SHA-256) when a connection is saved; the private key
   decrypts when a connection pool is opened. No call ever returns a password, and none is logged.
4. **This key pair serves company databases only.** It is not the token key pair (ADR 0008). It is kept outside every
   database, and each row names the key that encrypted it, so the key can be replaced.
5. The catalog's own connection comes from the environment: it is the one that cannot be stored in the catalog.
6. **System administrators are separate accounts** that sign in to the catalog. Their token names no company and opens the
   system calls only, never a company's data. A company user's token never opens the system calls.
7. **A company is added without a restart.** The administrator registers an existing empty database. The application tests
   the connection, runs the migrations, and only then activates the company. Suspending one refuses its requests.
8. A company whose database cannot be reached is unavailable alone. The application starts and serves the others.
9. The code is a module, `catalog`. `common` declares what it needs to know about companies, and the module supplies it.

10. **The package is checked in the application on each request**, from a copy of the catalog kept in memory. It is not in
    the token, which would keep an old package until it is renewed.
11. A tenant's database may be on any server, so a country that requires its data to stay there can have it.

## Rejected alternatives

- **Hashing the password.** Right for a user's sign-in, where it is compared. Useless for opening a connection.
- **The token key pair for both.** One leak would then forge tokens and open every database.
- **Creating the database from the application.** One step less, but it needs a user allowed to create databases.
- **A secret store such as Vault.** The better place for these passwords in production. One more system to run now; the
  key reference in each row leaves the way open.

## Consequences

A copy of the catalog alone reveals no password; a copy together with the private key reveals all. While one process both
saves and opens connections it holds both keys, so the pair protects more than a single key only after they are separated.
Losing the private key means entering every password again. Each active company costs a connection pool, so pools are
small and shrink when idle. They do not reach zero: the outbox relay reads every company's database each second. The
catalog becomes necessary for starting. With several application instances, a change must reach all of them: to be designed when there is a second one.

## As built

What was decided while building the database layer:

- A connection is stored in parts (host, port, name, user), not as a JDBC address, whose parameters can load classes. There
  is no place yet for TLS settings: they are needed before a company's database is on another server.
- Two companies cannot name the same database or the same user of one server. The catalog compares the text of the address,
  so one server under two names is not noticed.
- An active company moves to another connection only after the new one was opened and migrated.
- A company whose database fails is marked, answers 503 at once, and is tried again every 15 seconds.
- Health is down only when no company can work, so one dead database does not stop the service for the others.
- The catalog is needed at the start only. While it is down later, companies go on working from the copy in memory.
- Keys are files, `{key id}.public.der` and `{key id}.private.der`, in a directory of their own.

- Why a database cannot be used is one of five reasons for people. The words of the driver are in the log of the server only.
- The access rules name the program of each call (ADR 0010), and the catalog answers from memory whether the company has it.
  The copy is read again after each change, before the change is answered.
- **With several processes, only the one that made a change knows it.** The others keep the old package, and go on serving a
  suspended company, until they start again. This must be solved before a second process runs: by a message to all, or by
  reading the copy again every few seconds.

Not built: the first system administrator outside development, the first office and administrator of a company, and the most
users of a package.
