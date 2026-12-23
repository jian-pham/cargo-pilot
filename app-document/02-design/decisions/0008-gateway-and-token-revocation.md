# 0008. A gateway, key pairs, and tokens that can be revoked

- **Date:** 2026-12-23
- **Status:** The owner asked for the gateway, key pairs, revocation and Redis. They agreed to the answer
  when Redis is down (6). The token profile is a proposal. Built.
  See [As built](#as-built).

## Context

The backend is a modular monolith whose modules may leave one by one (ADR 0005). Callers should not notice when one does.
Access tokens are already signed with an RSA key pair, but a signed-out or blocked user's access token still works until
it expires, up to 15 minutes (ADR 0003), and the key cannot be replaced without signing everyone out.

## Decision

1. **Gateway.** `app-be/gateway` is a separate service on Spring Cloud Gateway (WebMVC). It is the only backend port
   reachable from outside. The Next server, for `/api` and for rendering, calls it instead of the application. Routes are
   configuration: when a module leaves, its route changes and its callers do not. It holds no business rule.
2. **Keys.** Only `platform` holds the private key. It publishes the public keys at a JWKS address, each with a `kid`. To
   replace a key, publish the new one beside the old, sign with the new one, and remove the old one after 15 minutes.
3. **Checked twice.** The gateway checks signature, expiry and revocation. The application checks signature and expiry
   again, then the permissions, and never trusts a user name sent in a header.
   **Permissions leave the token.** The application reads them from the tenant's database and keeps them in memory until
   a role or package changes. A change then works at once, and the token stays small: it travels in a cookie, which a
   browser limits to about 4 KB, and a user of a full system has hundreds of permissions.
4. **Revocation is by session.** One sign-in is one session: the refresh token family that exists today. Its id goes into
   the access token as `sid`. Revoking a session marks it in PostgreSQL, which stops refreshing, and writes
   `revoked:{sid}` to Redis for the life of an access token, which stops the tokens already issued.
5. The Redis write happens before the database commit, so a revocation that reports success is in force.
6. **When Redis cannot be reached, the gateway answers 503** and lets nothing through.

| Event | Sessions revoked |
| --- | --- |
| Sign out | That session |
| A spent refresh token is used again | That session |
| The user signs out everywhere | All of the user's sessions |
| An administrator revokes a user | All of the user's sessions |
| A user is blocked, or their password changes | All of the user's sessions, once those functions exist |

## Which JWT profile

Two standards carry the name, and they answer different questions:

- **RFC 9068, the shape of an access token: adopted.** The header has `typ: at+jwt` and a `kid`. The claims are `iss`,
  `aud`, `sub`, `client_id`, `iat`, `exp`, `jti`, and our own `tenant`, `sid` and `name`. Any library can
  check such a token, and moving to an identity server later does not change the services.
- **RFC 7523, a caller that proves itself with a JWT it signed: not for people.** It fits a program that owns a key pair,
  such as a partner's system calling us. It is added with the first such caller. A person has no key to sign with.

For several companies:

- One key pair signs for all companies. The signed `tenant` claim separates them, and a user is `tenant` and `sub`
  together, because two companies may both have an `admin`. A key pair per company adds keys to rotate and no separation,
  since the same process would hold them all.
- `aud` separates the two kinds of account: `cargopilot-api` for a company's user, `cargopilot-system` for a system
  administrator (ADR 0009). Each kind is refused on the other's calls.
- The gateway requires a company in a company user's token but does not look it up. The application does that.
- A token holds what every request needs and no more: no email, address or other personal data. Anybody can read a JWT.

## As built

What was decided while joining the application and the gateway. The owner has not confirmed it:

- **`kid` is the thumbprint of the key** (RFC 7638), not the name of its file. A new pair under an old name would otherwise
  be taken for the old one for as long as the gateway keeps the keys, five minutes.
- The application reads its keys at the start, so replacing one means two files and a restart:
  [how](../../06-operations/README.md). Every public key in the directory is accepted, one pair signs.
- The addresses are `/.well-known/jwks.json`, `POST /api/auth/logout-everywhere` and `DELETE /api/users/{loginId}/sessions`.
  The last needs `user:write`, which `ADMIN` got. The name is from the draft of the roles. The login id names the user, because
  no call tells an administrator any other id yet.
- **A token for `cargopilot-system` opens `/api/system/` and nothing else.** The gateway decides by the path, the application by
  the `access` of the API ([ADR 0010](0010-access-rules.md)). It names no tenant, office or permission. The wrong kind answers 401.
- `client_id` is `cargopilot-web`, the only program that signs people in.
- The token still has `office` and `zoneinfo` besides the claims below, and no permissions. The application replaces both with what
  the company's database says, on every request.
- **Permissions are read on every request and not kept in memory.** The design of [roles and controls](../roles-and-controls.md) asks
  to measure first, and has what it costs. An inactive user is refused by the same query, also when Redis lost a revocation.
- **When Redis cannot be written, signing out answers 503.** The session is revoked in PostgreSQL all the same, so it cannot be
  renewed, and its access token works until it expires. Sending the call again completes it.
- Renewing and revoking lock the user's row first, so a renewal under way cannot outlive a revocation.
- Redis writes to disk at once. Without that, restarting it would let revoked tokens in again.
- **Only the gateway knows revoked sessions.** Called directly, the application accepts such a token until it expires, so its
  port must not be reachable. The Compose file opens it on the machine itself, for the Swagger page.

## Rejected alternatives

- **A gateway inside the monolith.** It would have to be built again when the first module leaves.
- **Asking `platform` on every request.** Always right, but each request then costs a call and a query.
- **Revocations sent by RabbitMQ into the gateway's memory.** No Redis, but a restarted gateway forgets them.
- **Only a shorter token life.** Narrows the gap and never closes it.
- **Letting requests through when Redis is down.** The system stays up, and a revoked token works again unnoticed.

## Consequences

Two more processes to run, the gateway and Redis, and either one stops the product when it is down. A request makes one
more hop and one Redis read. Limiting sign-in attempts by address is not included.
