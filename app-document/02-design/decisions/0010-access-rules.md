# 0010. Roles in the database, API rules in a file

- **Date:** 2026-12-23
- **Status:** Accepted: the owner asked for it, as in the first version (its `access-rules/*.yml`). The file and its
  checks are built; roles that a tenant can change are not.

## Context

Two things decide whether a call is allowed, and they change at different times. **Who has a right** is changed by a
tenant's administrator on any day. **Which right an API needs** changes only when the code does. Today the second is
spread over annotations on each method, so nobody can read the whole list, and a forgotten one leaves an API open to
every signed-in user.

## Decision

A permission code, `<screen>:<control>`, joins the two sides.

```mermaid
flowchart LR
    user[User] --> role[Role]
    role -- database, changed at any time --> code["partner:write"]
    code -- access-rules file, changed with the code --> api["PUT /api/partners/{id}"]
    code -- same code --> button[Save button on the screen]
```

1. **In the tenant's database, dynamic:** roles, the controls of each screen a role has, and the roles of each user.
2. **In a file, fixed:** each module has `access-rules/<module>.yml`, listing **every API one by one**:

   ```yaml
   rules:
     - { method: GET,  path: "/api/partners",      access: ["partner:read"], program: MDM_CMP_PTN }
     - { method: PUT,  path: "/api/partners/{id}", access: ["partner:write"], program: MDM_CMP_PTN }
     - { method: POST, path: "/api/auth/login",    access: public }
     - { method: GET,  path: "/api/context",       access: signed-in, program: none }
     - { method: GET,  path: "/api/system/context", access: system }
   ```

   `system` is a token of a system administrator. The others but `public` need one of a tenant's user.

   A rule may also say `action: SIGN_IN`: what the history of actions calls the call ([History](../history.md)). Without it, a call
   that writes is a `SAVE`.

3. A list of codes means any one of them is enough. `{id}` stands for one value. Wildcards are refused.
4. **The file names permissions, never roles.** Tenants invent their own roles, so a role in the file would mean nothing
   to them, and changing it would need a release.
5. **The application does not start** when an API has no rule, a rule has no API, or two rules name the same API.
6. A call that matches no rule is refused.
7. The gateway does not read these files. It checks the token; the application decides rights, because it knows the
   tenant's roles.

8. Each rule for the users of a company also says to which `program` the call belongs, or `none`. The application asks the
   catalog whether the company's package has it (ADR 0009), before it looks at the permission.

## Rejected alternatives

- **Patterns such as `/api/partners/**`.** Shorter, but a new API is opened by an old line without anybody deciding it.
- **Annotations on methods.** Next to the code, but no single list to review, and forgetting one is silent.
- **API rules in the database too.** An API's need follows its code; a wrong row would open or close it in production.

## Consequences

A new API needs a line in the file, and forgetting it is noticed at once. The file can be reviewed by somebody who does
not read Java. Rules about the data itself, such as the office, stay in the services.
