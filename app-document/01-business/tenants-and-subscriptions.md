# Customers, tenants and subscriptions

- **Status:** Draft. The owner asked to start the catalog on 2026-12-23; the open questions are not answered, so the
  recommended answers are used until they are.

## Goal

Cargo Pilot is sold as a service. The system administrator records who buys it, opens a tenant for each of their companies,
and decides by a package what each tenant may use.

## Words

| Word | Meaning | Example |
| --- | --- | --- |
| Customer | Who signs the contract and pays | Northwind Logistics |
| Tenant | One company of a customer, usually one legal entity in one country. Has its own database | `northwind-ca`, `northwind-mx` |
| Office | A branch inside a tenant. Shares the tenant's database | Toronto, Vancouver |
| Package | A named list of programs and limits | Basic, Professional |
| Subscription | A tenant's package, with its dates and state | Professional, from 2027-01-01 |

A new country is a new tenant: tax, currency, accounts and where data may be stored differ. A new branch in the same
company is an office, because its people share partners, shipments and invoices.

## Not included

Online payment, invoices to customers, self-registration, single sign-on, and reports across tenants.

## Data

| Object | Fields and rules |
| --- | --- |
| Customer | Code (unique), name, contact, state |
| Tenant | Code (unique, never changes: users type it to sign in), name, customer, country, currency, language, state, and a time zone that only fills in the first office's |
| Tenant database | Address, user, encrypted password (ADR 0009). One for each tenant |
| Package | Code, name, programs, most users allowed |
| Subscription | Tenant, package, start, end. One in force at a time; old ones are kept |

## States and rules

1. A tenant is `PREPARING` → `ACTIVE` ⇄ `SUSPENDED` → `CLOSED`. Only an active one can be used. Closing deletes no data.
2. A user may open a program only when the tenant's package has it **and** the user's role allows it.
3. The package is read from the catalog and is not in the token, so a change works from the next request.
4. A program leaving a package hides its screens. Its data stays.
5. After the end date the tenant is read-only for 14 days, then suspended.
6. Suspending a customer suspends all of its tenants.
7. Every change by a system administrator is logged: who, when, before and after.
8. Activating a tenant makes its first office. The system administrator then names the first administrator and passes on a
   link that lets them choose a password. From then on the tenant [runs itself](users-and-offices.md).
9. The screens for offices, users and roles belong to every tenant. They are not in a package, so none can be sold without them.
10. System administrators sign in at an address of their own, with no company code, and never in the tenants' screens.

## Permissions

| Who | Can |
| --- | --- |
| System administrator | Everything in the catalog: customers, tenants, connections, packages, other administrators |
| Tenant administrator | [Offices and users](users-and-offices.md), and [roles](roles-and-permissions.md), of the tenant, within its package |
| User | What the role allows |

The system administrator has the highest rights over the service, but does not see a tenant's shipments or invoices.

## Acceptance criteria

- **AC-1** Given a customer, when the administrator adds a Canadian and a Mexican tenant, then each has its own database,
  currency and first office, and neither shows the other's data.
- **AC-2** Given a package without a program, when an administrator of that tenant calls it, then it is refused and not in the menu.
- **AC-3** Given a signed-in user, when a program is added to the package, then it works without signing in again.
- **AC-4** Given a suspended tenant, when a signed-in user calls anything, then it is refused at once.
- **AC-5** Given an expired subscription, then reading works and saving is refused; after 14 days both are refused.
- **AC-6** Given a tenant user's token, when it calls a system call, then it is refused, and the reverse.
- **AC-7** Given a connection that cannot be opened, when the administrator activates the tenant, then it stays `PREPARING`
  and the reason is shown.
- **AC-8** Given any answer or log line, then it holds no database password.
- **AC-9** Given a package with 5 users, when a sixth is added, then it is refused.
- **AC-10** Given an activated tenant, when its first administrator opens the link and chooses a password, then they can sign
  in, and the tenant has one office.
- **AC-11** Given an activation that failed halfway, when it is repeated, then there is still one first office.

## Open questions

1. A person works for both the Canadian and the Mexican tenant. **Recommended: an account in each tenant, both open in one
   browser through `/u/0` and `/u/1`, which exists.** One account for all tenants of a customer is nicer to use. It moves
   users out of the tenant's database, and is worth it when a customer asks for single sign-on.
2. Is the subscription per tenant or per customer? **Recommended: per tenant**, so Canada can have more than Mexico. The
   customer groups them for the contract.
3. May the system administrator enter a tenant's data to give support? **Recommended: not in this version.** Later, only
   with the tenant's consent, for a limited time, and logged.
4. Are 14 read-only days right? **Recommended: yes**, so a late payment does not stop a shipment under way.
5. The only administrator of a tenant forgets the password. May the system administrator make a new link?
   **Recommended: yes, for a user with the role `ADMIN` only**, logged where the tenant can see it. Without it such a
   tenant is locked out, but it lets a system administrator sign in as that user, so it weakens the answer to question 3.
