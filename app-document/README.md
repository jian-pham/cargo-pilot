# Documentation

The directories follow the life of a feature. Each stage starts from the output of the one before it.

| Stage | Question | Output | Passed when |
| --- | --- | --- | --- |
| [01 Business](01-business/) | What does the user need, and by which rules? | One file per feature, with numbered criteria | **Owner approves** |
| [02 Design](02-design/) | Which tables, calls and screens? | One file per feature; [architecture](02-design/architecture.md), [backend](02-design/backend.md), [frontend](02-design/frontend.md), [decisions](02-design/decisions/), [schema](02-design/schema.md), [API](02-design/api.md) | **Owner approves** |
| [03 Development](03-development/README.md) | How is it built with AI? | Code, one commit per task | The commit hook passes |
| [04 Testing](04-testing/README.md) | How is each criterion proven? | Tests carrying the criterion's number | All pass, and the owner tried it |
| [05 Deployment](05-deployment/README.md) | How does it run? | Images and `deploy/` | The stack is healthy |
| [06 Operations](06-operations/README.md) | How is it kept alive? | Backup, restore, troubleshooting | A restore was tried |

## Where each feature is

| Feature | Business | Design | Development | Testing |
| --- | --- | --- | --- | --- |
| Trade partners | Built before this process, no file | [Schema](02-design/schema.md), [API](02-design/api.md) | Done | Done |
| [Customers, tenants, subscriptions](01-business/tenants-and-subscriptions.md) | Approved | [Level 1 approved](02-design/three-levels.md), [screens](02-design/administration-screens.md), [decision](02-design/decisions/0009-tenant-catalog.md) | Built: the calls and the screens at `/system` | Backend tests, E2E of the screens |
| [Users and offices](01-business/users-and-offices.md) | Approved | [Offices](02-design/offices.md), [screens](02-design/administration-screens.md) approved | Built | Backend tests; E2E of AC-1, 3, 4 |
| [Roles and permissions](01-business/roles-and-permissions.md) | Approved, without the limit by office | [Approved](02-design/roles-and-controls.md) | Built, with the screen of roles. Not built: the limit by office, a control on a part of a screen | Backend tests of AC-1 to 5 and 7 to 9; E2E of AC-3, 5, 9 |
| [History of actions and changes](01-business/history.md) | Approved | [Approved](02-design/history.md) | Built, for partners, offices and users. Not built: fields that need another right (AC-7) | Backend tests of AC-1 to 6 and 8 to 11; E2E of AC-1, 2, 5, 9 |
| [Menu, programs and who sees them](01-business/menu-and-programs.md) | Approved | [Approved](02-design/menu-management.md). The [menu](02-design/menu.md) itself is built | Built, for the system administrator and for a company. Entries and programs are changed in their row. Every program of the product is listed, and one can be added with its page and buttons, all in the table. The standard menu says which are shown, how they are called and with which icon. The rights of a role are ticked one by one, or for a whole area or group. | Backend tests of AC-1 to 8, 10, 17 to 31 and 34 to 36; E2E of AC-1, 3, 5, 6, 10 to 20, 22 to 27, 29 to 36, and of ticking an area or group at both sites |
| [Buttons of a program](01-business/buttons.md) | Approved | [Approved](02-design/buttons.md) | Built: set in the side panel of Programs, given to roles, drawn on Users, Offices, Partners and Locations. Functions so far: open a program, and the password link of a user | Backend tests of AC-1 to 8; E2E of AC-1 to 7 |
| [Logic without a release](01-business/logic-without-release.md) | Approved | [One way to save](02-design/decisions/0035-one-way-to-save.md) and [the tab "Logic"](02-design/logic.md) approved | The frame of every save, for one record and a whole table, used by partners, locations, customers, choices, users, offices, administrators, packages and roles, and rules for partners and locations, set in the side panel of Programs. Not built: rules of any other record (users and offices on purpose), actions after saving, and programs in the frame ([they do not fit](02-design/decisions/0035-one-way-to-save.md#state)) | Backend tests of AC-1 to 7, for locations of AC-1 and 2; E2E of AC-1 to 4, 6 and 7 |
| [How the system calculates for a company](01-business/tenant-options.md) | [Decided](02-design/decisions/0036-logic-options.md) with the owner on 2026-12-28 | [Draft](02-design/logic-options.md), **waiting for a review** | Built to try it: four options of VAT, exchange rate and credit limit, set in the tab "Logic" of a tenant, read by the company under Options, used by the trial bill. Not built: amounts before the first save, a bill with a table of lines, a save that changes a second record | Backend tests of AC-1 to 8; E2E of AC-1 to 6 |
| [Options of a tenant](01-business/tenant-options.md) | Approved | [Approved](02-design/settings.md); [file and backups](02-design/settings-file.md); [setting up a screen](02-design/screen-setup.md) | Tasks 1 to 4 and 6 of 7: users arrange the columns of the partner list, and a company sets the rows on a page for all lists or one, which fields of a partner are required or hidden, and the country and time zone offered first for a location. On the real list and form of partners and locations it arranges the columns for its users, with a lock, and names fields and columns in each language. The configuration file and its weekly and monthly backups. Not built: other options | Backend tests of AC-1 to 13, the last on the resolving alone; E2E of the columns, the rows, required and hidden fields with AC-14, the country offered first, the file and restoring, setting up a screen |
| Shortcuts, also of a user's own | Asked for by the owner, no file | [Shortcuts](02-design/shortcuts.md), [of a user](02-design/shortcuts-of-users.md), approved | Built at both sites | Backend tests and E2E at both sites |
| Failures, logs and reports of the frontend | Asked for by the owner, no file | [Approved](02-design/frontend-errors.md) | Built at both sites: pages in the tab, a crash stays in its tab, messages at the forms, the log of the web server, reports of browsers, and signing in on top of the page when typed text would be lost | E2E of AC-1 to 5 |
| Animations, switched off by each user | Asked for by the owner, no file | [Frontend](02-design/frontend-structure.md#animations), [storing](02-design/settings.md#what-users-set-for-the-whole-application), not reviewed yet | Built at both sites | Backend tests and E2E at both sites |
| [Locations](01-business/locations.md), with the ports | Approved | [Approved](02-design/locations.md) | Built | Backend tests of all; E2E of AC-1, 5, 7, 8, 10, 11 |
| [Choice lists](01-business/code-lists.md), known elsewhere as master and sub codes | Approved | [Approved](02-design/choice-lists.md) | Built, with "Partner group" of trade partners as the first list | Backend tests of all; E2E of AC-2, 4, 5 |
| [Shipment](01-business/shipment.md) | **Draft, waiting for the owner** | | | |
| Freight, invoice, print, EDI content | [Rules proposed](01-business/scope.md) | | | |

Nothing is deployed anywhere but a developer's machine.
