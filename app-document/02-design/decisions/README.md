# Decisions

One file per decision. To change one, write a new file and mark the old one superseded. Numbering restarted at 0001 on
2026-12-23 together with the code; the 51 records of the first version were lost, except old 0050 and 0051.

The file of a decision has its exact status. This table is the overview.

| # | Decision | Agreed | Built |
| --- | --- | --- | --- |
| [0001](0001-one-repository.md) | One repository | To be confirmed | Yes |
| [0002](0002-one-database-per-company.md) | One database per company | Yes | Yes |
| [0003](0003-tokens-and-server-rendering.md) | Several accounts, readable tokens, server rendering | Yes | Yes |
| [0004](0004-outbox-and-edi-service.md) | EDI behind an outbox | Yes | Partly |
| [0005](0005-modular-monolith.md) | Modular monolith | Yes | Yes |
| [0006](0006-documents-before-code.md) | Documents before code | Yes | Yes |
| [0007](0007-technology-stack.md) | Technology stack | Yes, data row replaced by 0015 | Partly |
| [0008](0008-gateway-and-token-revocation.md) | Gateway, key pairs, revocation | Partly | Yes |
| [0009](0009-tenant-catalog.md) | Tenant catalog | Yes | Yes |
| [0010](0010-access-rules.md) | Roles in the database, API rules in a file | Yes | Yes |
| [0011](0011-frontend-calls-and-components.md) | Frontend calls and components | Yes | Partly |
| [0012](0012-gridnova-data-grid.md) | The gridnova data grid | Yes | Yes |
| [0013](0013-addresses.md) | Addresses | Yes | Yes |
| [0014](0014-time-and-office-time-zone.md) | Time as an epoch, shown on the office's clock | Partly | Yes, except entering a time |
| [0015](0015-backend-module-layout.md) | The same packages in every backend module | Yes, the packages replaced by 0037 | Yes |
| [0016](0016-refusals-and-languages.md) | Refusals and languages | Partly | Backend and gateway |
| [0017](0017-logging.md) | Logging | Yes | Yes |
| [0018](0018-openapi-per-module.md) | API documentation by module | The split | The page |
| [0019](0019-history-of-changes.md) | History of changes and actions | Yes | Yes, for partners |
| [0020](0020-money-and-exchange-rates.md) | Money and exchange rates | No | No |
| [0021](0021-document-numbers.md) | Document numbers | No | No |
| [0022](0022-weights-and-measures.md) | Weights and measures | No | No |
| [0023](0023-saving-twice.md) | Saving twice makes one record | Yes | Yes, but for messages and invoices |
| [0024](0024-system-address.md) | System administrators have their own address, `/system` | The address | Yes |
| [0025](0025-screen-codes.md) | The code of a screen says where it is in the menu | Yes | Yes |
| [0026](0026-where-a-record-opens.md) | A record is changed in its row, in a side panel, or in a tab | Yes | Yes |
| [0027](0027-storybook.md) | Designs are kept in Storybook | Yes | Yes |
| [0028](0028-names-by-language.md) | A main name, and others by language in one column | Yes | Yes |
| [0029](0029-languages-by-configuration.md) | The backend's configuration has the list of languages | Yes | Yes |
| [0030](0030-a-table-is-saved-as-a-whole.md) | A table is edited cell by cell and saved as a whole | Yes | Yes |
| [0031](0031-the-page-of-a-program-is-data.md) | Which page a program opens is set in the database | Superseded by 0033 | No |
| [0032](0032-the-url-of-a-program.md) | The address shows the url of a program, not its code | Yes | Yes |
| [0033](0033-the-page-is-found-by-the-code.md) | The page is found by the code, and every code can be changed | Yes | Yes |
| [0034](0034-buttons-are-data.md) | The buttons of a screen are data, their functions are source | Yes | Yes |
| [0035](0035-one-way-to-save.md) | Every record is saved the same way, with a before and an after | Yes | Yes, but for programs |
| [0036](0036-logic-options.md) | An option that changes logic belongs to one decision, in one class | Yes | Yes, with a trial bill |
| [0037](0037-ports-and-adapters.md) | The backend is built of ports and adapters | Yes | Yes |
| [0038](0038-options-act-everywhere.md) | An option can act anywhere: on screens, before a save and after it | Yes | Yes, with a demo |
| [0039](0039-one-readable-crud.md) | One readable class for create, update, delete and view, and steps with a condition | Yes | Yes, with the demo orders and the credit limit of the trial bill |
| [0040](0040-options-on-screens.md) | The screens follow what the backend decides about an option | Point 7 by the owner, 2027-01-02 | Point 7, for the bill of lading of the demo |
| [0041](0041-order-of-options.md) | The code declares the steps of options, and their order is set for a company | No | Backend only, at the request of the owner |
| [0042](0042-logic-of-one-call.md) | A method of a service can add logic to a save | No | Backend only, at the request of the owner |
| [0043](0043-lines-of-a-record.md) | Lines of a record are saved with one shared helper | No | Yes, with the demo orders, at the request of the owner |
