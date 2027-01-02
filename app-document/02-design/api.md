# API

The list of every API. Load tests and penetration tests start here. `ApiListTest` fails when a row is missing, is left over,
or names another access than the `access-rules` files.

| Method | Path | Access | Request | Success | Refusals besides the general ones |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | public | `{tenant, loginId, password}` | 200, tokens | 401 `badCredentials` |
| POST | `/api/auth/refresh` | public | `{tenant, refreshToken}` | 200, new tokens | 401 `badRefreshToken` |
| POST | `/api/auth/logout` | public | `{tenant, refreshToken}` | 204, the session is over at once | 503 `unavailable` |
| POST | `/api/auth/password-link` | public | `{tenant, token, password}`, the parts of a link, and at least 12 characters and at most 72 bytes | 204, every session of that user is over | 401 `badLink`, 503 `unavailable` |
| POST | `/api/auth/logout-everywhere` | signed-in | | 204, every session of the caller is over | 503 `unavailable` |
| GET | `/api/offices` | `office:read`, `user:read` | `?q=&page=0&size=50` | 200, one page of `Office` | |
| GET | `/api/offices/{id}` | `office:read` | | 200 `Office` | 404 `notFound` |
| GET | `/api/offices/{id}/history` | `office:read` | `?page=0&size=50` | 200, one page of changes, newest first | 404 `notFound` |
| POST | `/api/offices` | `office:write` | `{code, name, timeZone}` | 201 `Office` | 409 `conflict` |
| PUT | `/api/offices/{id}` | `office:write` | `{name, timeZone, active, version}` | 200 `Office` | 404 `notFound`, 409 `officeInUse`, `staleVersion` |
| GET | `/api/user-limit` | `user:read` | | 200 `{active, most}`, the active users and the most the package allows | |
| GET | `/api/users` | `user:read` | `?q=&office=&page=0&size=50`, `office` being the code of one | 200, one page of `User` | |
| GET | `/api/users/{id}` | `user:read` | | 200 `User` | 404 `notFound` |
| GET | `/api/users/{id}/history` | `user:read` | `?page=0&size=50` | 200, one page of changes, newest first | 404 `notFound` |
| POST | `/api/users` | `user:write` | `{loginId, displayName, email, office, roles, language}` | 201 `{user, link, expiresAt}` | 409 `conflict`, `notYoursToGive`, `userLimitReached` |
| PUT | `/api/users/{id}` | `user:write` | `{displayName, email, office, roles, language, active, version}` | 200 `User`. Making somebody inactive ends every session of them | 404 `notFound`, 409 `lastAdministrator`, `notYoursToGive`, `userLimitReached`, `staleVersion`, 503 `unavailable` |
| POST | `/api/users/{id}/password-link` | `user:password-link` | | 201 `{link, expiresAt}`, every session of that user is over | 404 `notFound`, 409 `userInactive`, `notYoursToGive`, 503 `unavailable` |
| DELETE | `/api/users/{loginId}/sessions` | `user:write` | | 204, every session of that user is over | 404 `notFound`, 503 `unavailable` |
| GET | `/api/languages` | public | | 200 list of `Language`, in the order to offer them. For both sites, the same for everybody | |
| GET | `/.well-known/jwks.json` | public | | 200, the public keys of access tokens, as RFC 7517 shapes them and not in an `Envelope` | |
| GET | `/api/context` | signed-in | | 200, user, tenant with its name, office, time zone, permissions, and the screens in the order of the menu, each with its `area`, its `group`, the `controls` this user has on it, `[{code, name}]`, its `buttons` ([Buttons](buttons.md#calls)), `alias`, the code to show instead of `code` or null, `url`, and `hidden`. Area, group and screen have an `icon`, or null. `shortcuts` as the user set them, and `animations`, false when the user switched them off | |
| GET | `/api/menu` | `menu:read` | | 200, every `MenuEntry` of the company in the order of the menu, hidden ones too | |
| POST | `/api/menu/changes` | `menu:write` | `{added: [...], changed: [...], deleted: [{kind, code, version}]}`, at most 200 of each. A row is `kind`, `code`, the fields of a `MenuEntry` that change, and its `version`. `deleted` may be left out; only own ones, after everything else | 200 `[MenuEntry]`, the added ones first. Everything is saved, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)) | 400 `validation`, 409 `staleVersion`, both with the rows in `fields` |
| PUT | `/api/menu/{kind}/{code}` | `menu:write` | The fields of a `MenuEntry` that change, and its `version` | 200 `MenuEntry` | 404 `notFound`, 409 `menuNeeded`, `staleVersion` |
| DELETE | `/api/menu/{kind}/{code}` | `menu:write` | | 204. An own area or group is deleted, any other is as the standard again | 404 `notFound`, 409 `menuNotEmpty` |
| DELETE | `/api/menu` | `menu:write` | | 204, the whole menu is as the standard | |
| GET | `/api/programs` | `menu:read` | | 200, the screens the company can use, `[{code, name, area, group, controls}]` | |
| PUT | `/api/settings/shortcuts` | signed-in | `{shortcuts}`, all that differ from the product: keys by the name of the action, such as `{"list.new": "alt+a", "tab.close": null}`, null for none | 204 | |
| PUT | `/api/settings/animations` | signed-in | `{animations}`, true or false | 204 | |
| GET | `/api/settings/{place}` | signed-in | `place` is the code of a screen | 200 `Settings` | 404 `notFound`: the screen has nothing to set, or the caller cannot open it |
| PUT | `/api/settings/{place}/own-columns` | signed-in | `{columns: [{name, width, hidden}]}`, in the order in which they stand. `width` in pixels, 40 to 2000, or null | 200 `Settings` | 404 `notFound`, 409 `settingLocked` |
| DELETE | `/api/settings/{place}/own-columns` | signed-in | | 204, the caller has the columns of the company again | 404 `notFound` |
| GET | `/api/options` | `option:read` | | 200 `[OptionSubject]` | |
| GET | `/api/options/logic` | `option:read` | | 200 `[LogicOption]`, how the system calculates for this company ([Logic options](logic-options.md#calls)). To read only | |
| GET | `/api/options/choices` | signed-in | `?program=ACC_OPR_DBL`, or nothing for all | 200 `{"demo.tax": "VAT"}`: the choice that counts for this company, of every option with named choices and of the numbers that screens follow ([What options do](option-effects.md)) | |
| GET | `/api/trial-bills` | `trial-bill:read` | `?q=&page=0&size=50` | 200, one page of `TrialBill`, the newest first. [Only to try logic options](logic-options.md#the-trial-bill) | |
| GET | `/api/trial-bills/start` | `trial-bill:write` | | 200 `{vatWay, rateDateFrom, localCurrency}`: what counts for a new one | |
| GET | `/api/trial-bills/customers` | `trial-bill:write` | `?q=&page=0&size=20` | 200, one page of `{id, code, name}`: the active trade partners | |
| GET | `/api/trial-bills/{id}` | `trial-bill:read` | | 200 `TrialBill` | 404 `notFound` |
| GET | `/api/trial-bills/{id}/history` | `trial-bill:read` | `?page=0` | 200, one page of `Change` | 404 `notFound` |
| POST | `/api/trial-bills` | `trial-bill:write` | `{number, customerId, billDate, departureDate, currency, rate, vat, lines, version}`, amounts as text | 201 `TrialBill` | 400 `validation`, 409 `conflict`, `warningsToAccept` |
| PUT | `/api/trial-bills/{id}` | `trial-bill:write` | The same | 200 `TrialBill`, calculated the way it was made | The same, and 404 `notFound`, 409 `staleVersion` |
| GET | `/api/demo-orders` | `demo-grid:read` | `?q=&page=0&size=50` | 200, one page of `DemoOrder`, the newest first, each with its `state` and `invoiceNumber`. [Only to try options](option-effects.md#the-demo) | |
| GET | `/api/demo-orders/options` | `demo-form:read`, `demo-lines:read`, `demo-grid:read` | | 200 `[LogicOption]`, those of the demo | |
| POST | `/api/demo-orders` | `demo-form:write`, `demo-lines:write` | `{number, customer, city, port, taxNumber, currency, rate, note, lines, tried, version}`, amounts as text. `tried` takes the place of what the company chose, only here. Each of `lines` has the `id` that it was answered with, null for a new one; a stored line whose id is not sent is deleted. Lines with the amount 0 are left out; at least one must have more | 201 `DemoOrder` | 400 `validation`, 409 `warningsToAccept` |
| POST | `/api/demo-orders/changes` | `demo-grid:write` | `{changed: [{id, …}]}`, all or nothing | 200 `[DemoOrder]` | The same, and 409 `staleVersion` |
| PUT | `/api/demo-orders/{id}` | `demo-form:write`, `demo-lines:write` | As a new one | 200 `DemoOrder`, saved with the choices it was made with | The same, and 404 `notFound`. 400 at `state` (`wrongState`) when it is issued or cancelled, in a table too |
| POST | `/api/demo-orders/{id}/confirm` | `demo-form:confirm-order`, `demo-lines:confirm-order` | `?version=0`, no body | 200 `DemoOrder`, CONFIRMED, from DRAFT. The credit limit is looked at again | 400 `validation` at `state` (`wrongState`) or above the limit, 409 `warningsToAccept`, `staleVersion`, 404 `notFound` |
| POST | `/api/demo-orders/{id}/issue` | `demo-form:issue-order`, `demo-lines:issue-order` | `?version=0`, no body | 200 `DemoOrder`, ISSUED, from CONFIRMED, with its `invoiceNumber`. It cannot be changed or deleted any more | 400 `validation` at `state` (`wrongState`), 409 `staleVersion`, 404 `notFound` |
| POST | `/api/demo-orders/{id}/cancel` | `demo-form:cancel-order`, `demo-lines:cancel-order` | `?version=0`, no body | 200 `DemoOrder`, CANCELLED, from any other state. It stays, and nothing can be done with it | The same |
| GET | `/api/demo-bls` | `demo-bl:read` | `?q=&page=0&size=50` | 200, one page of `DemoBl`, the newest first. [Only to try options on a large screen](demo-bill-of-lading.md) | |
| GET | `/api/demo-bls/options` | `demo-bl:read` | | 200 `[LogicOption]`, those of this screen | |
| GET | `/api/demo-bls/charges` | `demo-bl:read` | | 200 `[{code, name, containerUnit, looseUnit, sellRate, agentRate, buyRate, vatPercent, tables, usual, fee}]`, [what can be charged](demo-bill-of-lading.md#charges), with the name in the language of the caller and rates as text | |
| GET | `/api/demo-bls/{id}` | `demo-bl:read` | | 200 `DemoBl` | 404 `notFound` |
| POST | `/api/demo-bls` | `demo-bl:write` | `{number, customer, …, containers, charges, agentCharges, costs, tried, version}`, rates, weights and volumes as text. [The lines of the three tables](demo-bill-of-lading.md#freight) are alike and sent without amounts, which the answer has. `tried` takes the place of what the company chose | 201 `DemoBl` | 400 `validation`, 409 `warningsToAccept`, `settingsChanged` |
| PUT | `/api/demo-bls/{id}` | `demo-bl:write` | As a new one | 200 `DemoBl`, saved with the choices it was made with | The same, 404 `notFound`, 409 `staleVersion` |
| DELETE | `/api/demo-bls/{id}` | `demo-bl:write` | `?version=0` | 204 | 404 `notFound`, 409 `staleVersion` |
| DELETE | `/api/demo-orders/{id}` | `demo-form:write`, `demo-lines:write` | `?version=0` | 204, its tasks go too | 400 `validation`, also when it is issued or cancelled, 404 `notFound`, 409 `staleVersion` |
| PUT | `/api/options/{place}/{name}` | `option:write` | `{value, locked}`. `place` is `block:list`, or the code of a screen that differs. `name` can be `columns` or `label.{field}` too. `locked` only for `columns`; missing means false | 204, in force from the next request | 400 `validation` at `value`, `value[1].name`, `.width`, `.hidden` or `locked`, 403 `subscriptionReadOnly`, 404 `notFound` |
| DELETE | `/api/options/{place}/{name}` | `option:write` | | 204, the place follows the one before it again. With `columns` the lock goes too | 403 `subscriptionReadOnly`, 404 `notFound` |
| GET | `/api/options/file` | `option:read` | | 200 `OptionFile` | |
| POST | `/api/options/file/differences` | `option:write` | `OptionFile` | 200 `Compared`, nothing is changed | 400 `validation` names each wrong option, 409 `fileOfAnotherCompany` |
| PUT | `/api/options/file` | `option:write` | `{file, version}`, the `version` being that of `Compared` | 204, the options are those of the file | 400 `validation`, 403 `subscriptionReadOnly`, 409 `fileOfAnotherCompany`, `staleVersion` |
| GET | `/api/options/backups` | `option:read` | | 200 `[{id, kind, period, createdAt, version}]`, the newest first | |
| GET | `/api/options/backups/{id}` | `option:read` | | 200 `{backup, file, compared}` | 404 `notFound` |
| POST | `/api/options/backups/{id}/restore` | `option:write` | `{version}`, that of `Compared` | 204 | 403 `subscriptionReadOnly`, 404 `notFound`, 409 `staleVersion` |
| GET | `/api/choice-lists` | `choice-list:read` | | 200 `[ChoiceList]`, by name | |
| GET | `/api/choice-lists/{list}/choices` | `choice-list:read` | | 200 `[Choice]`, all of them in their order, not paged | 404 `notFound` |
| POST | `/api/choice-lists/{list}/changes` | `choice-list:write` | `{added: [...], changed: [...], deleted: [{id, version}]}`, at most 200 of each. An added row is `{code, name, names, sortOrder, active, remark}`, a changed one has `id` and `version` instead of `code`. `deleted` may be left out | 200 `[Choice]`, the added ones first. Everything is saved, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)) | 400 `validation`, 409 `staleVersion`, both with the rows in `fields`, 403 `subscriptionReadOnly`, 404 `notFound`, 409 `conflict` |
| GET | `/api/roles` | `role:read`, `user:read` | `?q=&page=0&size=50` | 200, one page of `Role` | |
| POST | `/api/roles` | `role:write` | `{code, name, controls}`. A copy sends the controls of the other role | 201 `RoleControls` | 403 `notInPackage`, 409 `conflict`, `notYoursToGive` |
| PUT | `/api/roles/{id}` | `role:write` | `{name, version}` | 200 `Role` | 404 `notFound`, 409 `roleIsSystem`, `staleVersion` |
| DELETE | `/api/roles/{id}` | `role:write` | | 204 | 404 `notFound`, 409 `roleIsSystem`, `roleInUse` |
| GET | `/api/roles/{id}/controls` | `role:read` | | 200 `RoleControls` | 404 `notFound` |
| PUT | `/api/roles/{id}/controls` | `role:write` | `{controls, version}`, the codes of all controls the role shall have | 200 `RoleControls`. In force from the next request | 403 `notInPackage`, 404 `notFound`, 409 `roleIsSystem`, `notYoursToGive`, `staleVersion` |
| GET | `/api/activities` | `activity:read` | `?from=&to=&loginId=&screen=&action=&result=&page=0&size=50`. Days as `2026-12-23` in the reader's office, both included; `result` is `done`, `refused` or a code | 200, one page of what users did, newest first | |
| GET | `/api/activities/{id}` | `activity:read` | | 200 `{activity, changes}` | 404 `notFound` |
| GET | `/api/partners` | `partner:read` | `?q=&partnerGroup=&page=0&size=50`, `partnerGroup` being the code of a choice | 200, one page | |
| GET | `/api/partners/{id}` | `partner:read` | | 200 | 404 `notFound` |
| GET | `/api/partners/{id}/history` | `partner:read` | `?page=0&size=50` | 200, one page of changes, newest first | 404 `notFound` |
| POST | `/api/partners` | `partner:write` | Partner. `partnerGroup` is the code of an active choice of the list `partner-group`, or null | 201 | 409 `conflict` |
| PUT | `/api/partners/{id}` | `partner:write` | Partner with the `version` that was read. A `partnerGroup` that it had already may be inactive | 200 | 404 `notFound`, 409 `staleVersion`, `conflict` |
| GET | `/api/locations` | `location:read` | `?q=&kind=&active=&page=0&size=50`, `kind` being `SEAPORT`, `AIRPORT` or `INLAND` | 200, one page of `Location` | |
| GET | `/api/locations/{id}` | `location:read` | | 200 `Location` | 404 `notFound` |
| GET | `/api/locations/{id}/history` | `location:read` | `?page=0&size=50` | 200, one page of changes, newest first | 404 `notFound` |
| POST | `/api/locations` | `location:write` | `{code, name, country, kinds, timeZone}` | 201 `Location` | 409 `conflict` |
| PUT | `/api/locations/{id}` | `location:write` | `{name, country, kinds, timeZone, active, version}` | 200 `Location` | 404 `notFound`, 409 `staleVersion` |
| POST | `/api/system/auth/login` | public | `{loginId, password}` | 200, tokens | 401 `badCredentials` |
| POST | `/api/system/auth/refresh` | public | `{refreshToken}` | 200, new tokens | 401 `badRefreshToken` |
| POST | `/api/system/auth/logout` | public | `{refreshToken}` | 204, the session is over at once | 503 `unavailable` |
| POST | `/api/system/auth/password` | public | `{token, password}`, the token of a link, and at least 12 characters and at most 72 bytes | 204, every session of that person is over | 401 `badLink`, 503 `unavailable` |
| POST | `/api/system/tenants/{code}/first-administrator` | system | `{loginId, displayName, email}` | 201 `{link, expiresAt}`, every session of that user is over | 404 `notFound`, 409 `tenantState`, `administratorExists`, `notAdministrator`, 503 `unavailable` |
| GET | `/api/system/administrators` | system | `?q=&page=0&size=50` | 200, one page of `{id, loginId, displayName, active, version}` | |
| GET | `/api/system/administrators/{id}` | system | | 200, the administrator | 404 `notFound` |
| POST | `/api/system/administrators` | system | `{loginId, displayName}` | 201 `{administrator, link, expiresAt}` | 409 `conflict` |
| POST | `/api/system/administrators/changes` | system | `{added: [{loginId, displayName}], changed: [{id, displayName, active, version}]}`, at most 200 of each | 200 `{added: [{administrator, link, expiresAt}], changed: [Administrator]}`. Everything is saved, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)) | 400 `validation`, 409 `staleVersion`, both with the rows in `fields`, such as `added[0].loginId` or `changed[1].active`; 503 `unavailable` |
| PUT | `/api/system/administrators/{id}` | system | `{displayName, active, version}` | 200, the administrator | 404 `notFound`, 409 `ownAccount`, `lastAdministrator`, `staleVersion`, 503 `unavailable` |
| POST | `/api/system/administrators/{id}/password-link` | system | | 201 `{link, expiresAt}`, every session of that person is over | 404 `notFound`, 503 `unavailable` |
| GET | `/api/system/context` | system | | 200 `{loginId, displayName, shortcuts, animations}` | |
| PUT | `/api/system/shortcuts` | system | `{shortcuts}`, as for tenants | 204 | |
| PUT | `/api/system/animations` | system | `{animations}`, true or false | 204 | |
| GET | `/api/system/customers` | system | `?q=&page=0&size=50` | 200, one page of `Customer` | |
| GET | `/api/system/customers/{id}` | system | | 200 `Customer` | 404 `notFound` |
| POST | `/api/system/customers` | system | `{code, name, contact}` | 201 `Customer` | 409 `conflict` |
| POST | `/api/system/customers/changes` | system | `{added: [{code, name, contact}], changed: [{id, name, contact, version}]}`, at most 200 of each | 200 `[Customer]`, the added ones first. Everything is saved, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)) | 400 `validation`, 409 `staleVersion`, both with the rows in `fields`, such as `added[0].code` or `changed[3].version` |
| PUT | `/api/system/customers/{id}` | system | `{name, contact, version}` | 200 `Customer` | 404 `notFound`, 409 `staleVersion` |
| POST | `/api/system/customers/{id}/suspend` | system | | 200 `Customer`. Its active tenants are suspended with it | 404 `notFound`, 409 `customerState` |
| POST | `/api/system/customers/{id}/activate` | system | | 200 `Customer`. Its tenants stay suspended | 404 `notFound`, 409 `customerState` |
| GET | `/api/system/programs` | system | | 200, every `Program`: built, added, or `reserved`. Without the reserved ones while no company's database could be opened since the start | |
| POST | `/api/system/programs` | system | `{code, name, url, controls}`, the last two may be absent. `url` is one such as `partners` that no other program has ([ADR 0032](decisions/0032-the-url-of-a-program.md)). `controls` are `{code, name, names}` | 201 `Program`, at the end of its group and on. The menu shows it only once the standard menu does | 409 `conflict` for a code that is built or was added, 503 `unavailable` while no company's database could be opened since the start |
| POST | `/api/system/programs/changes` | system | `{added: [{code, name, url, controls}], changed: [{code, newCode, name, active, url, controls, version}], deleted: [{code, version}]}`, at most 200 of each. `added` and `deleted` may be left out. `added` as in `POST`, the newest first; `deleted` only `own` ones that no package has; `changed` as in `PUT`; also a `reserved` one, with `version` null, which is then added, and off unless `active` is true | 200 `[Program]`, the added ones first. Everything is saved, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)) | 400 `validation`, 409 `staleVersion`, both with the rows in `fields`, such as `changed[3].active` with `menuNeeded` |
| PUT | `/api/system/programs/{code}` | system | `{newCode, name, active, url, controls, version}`, each but `version` may be absent. `controls` only for an `own` one, all of them. `newCode` renames an `own` one, and becomes the `alias` of any other ([ADR 0033](decisions/0033-the-page-is-found-by-the-code.md)). An empty `url` takes it away | 200 `Program`. In force from the next request, in every company | 404 `notFound`, 400 `validation` for a `newCode` in use, 409 `menuNeeded`, `programOfProduct`, `staleVersion` |
| DELETE | `/api/system/programs/{code}` | system | | 204. Only for an `own` one | 404 `notFound`, 409 `programOfProduct`, `programInPackage` |
| GET | `/api/system/programs/{code}/buttons` | system | | 200, `ProgramButtons`: `{code, version, controls, places, fields, functions, groups, buttons}` ([Buttons](buttons.md#calls)) | 404 `notFound`, also for a `reserved` one |
| PUT | `/api/system/programs/{code}/buttons` | system | `{version, controls, groups, buttons}`, all of them in their order. `controls` only for an `own` one; absent, they stay | 200, the same | 400 `validation` at the field, 404 `notFound`, 409 `staleVersion`, `programOfProduct` |
| GET | `/api/system/programs/{code}/rules` | system | | 200, `ProgramRules`: `{code, number, setAt, fields, rules}` ([Logic](logic.md#calls)) | 404 `notFound`, also for a `reserved` one |
| PUT | `/api/system/programs/{code}/rules` | system | `{number, rules}`, all of them in their order. A new one has no `id` | 200, the same. They count from the next save | 400 `validation` at the field, 404 `notFound`, 409 `staleVersion` |
| GET | `/api/system/programs/{code}/rules/{id}/versions` | system | | 200, `[{number, time, by, rule}]`, the times when this rule changed, the latest first | 404 `notFound` |
| POST | `/api/system/programs/{code}/rules/try` | system | `{rule, before, now}`: values by field, `before` null for a new record | 200, `{met, value, message}`. Reads and writes no record | 400 `validation` at the field, 404 `notFound` |
| GET | `/api/system/menu` | system | | 200, every `MenuEntry` of the standard | 503 `unavailable` while no company's database could be opened since the start |
| POST | `/api/system/menu/changes` | system | As `/api/menu/changes` | 200 `[MenuEntry]` | 400 `validation`, 409 `staleVersion`, 503 `unavailable` |
| PUT | `/api/system/menu/{kind}/{code}` | system | As `/api/menu/{kind}/{code}` | 200 `MenuEntry` | 404 `notFound`, 409 `menuNeeded`, `staleVersion`, 503 `unavailable` |
| DELETE | `/api/system/menu/{kind}/{code}` | system | | 204 | 404 `notFound`, 409 `menuNotEmpty`, 503 `unavailable` |
| GET | `/api/system/starting-roles` | system | | 200 `[{code, name}]`, the roles a new company starts with, without `ADMIN` | |
| GET | `/api/system/starting-roles/{code}/controls` | system | | 200 `StartingRights` | 404 `notFound` |
| PUT | `/api/system/starting-roles/{code}/controls` | system | `{controls, version}`, the codes of all controls | 200 `StartingRights`. For companies activated later | 404 `notFound`, 409 `staleVersion` |
| GET | `/api/system/packages` | system | `?q=&page=0&size=50` | 200, one page of `Package` | |
| GET | `/api/system/packages/{id}` | system | | 200 `Package` | 404 `notFound` |
| POST | `/api/system/packages` | system | `{code, name, maxUsers, programs}` | 201 `Package` | 409 `conflict` |
| POST | `/api/system/packages/changes` | system | `{added: [{code, name, maxUsers, programs}], changed: [{id, name, maxUsers, programs, version}]}`, at most 200 of each | 200 `[Package]`, the added ones first. Everything is saved, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)). In force from the next request | 400 `validation`, 409 `staleVersion`, both with the rows in `fields`, such as `added[0].code` or `changed[3].programs` |
| PUT | `/api/system/packages/{id}` | system | `{name, maxUsers, programs, version}` | 200 `Package`. In force from the next request | 404 `notFound`, 409 `staleVersion` |
| GET | `/api/system/tenants` | system | `?q=&page=0&size=50&state=&customer=`, the code of a customer | 200, one page of `TenantRow` | |
| GET | `/api/system/tenants/{code}` | system | | 200 `Tenant` | 404 `notFound` |
| POST | `/api/system/tenants` | system | `{code, name, customerCode, country, currency, timeZone, language, connection, packageCode, startsOn, endsOn}` | 201 `Tenant`, `PREPARING` | 409 `conflict`, `customerState` |
| PUT | `/api/system/tenants/{code}` | system | `{name, language, version}` | 200 `Tenant` | 404 `notFound`, 409 `staleVersion` |
| GET | `/api/system/tenants/{code}/logic` | system | | 200 `TenantLogic`: `{code, version, options, orders}` ([Logic options](logic-options.md#calls)) | 404 `notFound` |
| PUT | `/api/system/tenants/{code}/logic` | system | `{version, values, orders}`: all that are chosen, by the name of the option, and in which order they run, by the record | 200, the same. They count from the next save | 400 `validation` at `values.{name}` or `orders.{record}`, 404 `notFound`, 409 `staleVersion` |
| POST | `/api/system/tenants/connection-test` | system | `Connection` | 204 | 409 `connectionFailed` |
| PUT | `/api/system/tenants/{code}/connection` | system | `Connection` | 200 `Tenant`. An active one moves only when the new database works | 404 `notFound`, 409 `connectionFailed`, `tenantState`, `conflict` |
| POST | `/api/system/tenants/{code}/activate` | system | | 200 `Tenant`. When the database cannot be used the state stays, with `stateReason` | 404 `notFound`, 409 `tenantState`, `customerState` |
| POST | `/api/system/tenants/{code}/suspend` | system | | 200 `Tenant` | 404 `notFound`, 409 `tenantState` |
| POST | `/api/system/tenants/{code}/subscriptions` | system | `{packageCode, startsOn, endsOn}` | 201 `Tenant` | 404 `notFound`, 409 `subscriptionOverlap`, `tenantState` |
| GET | `/api/system/log` | system | `?q=&page=0&size=50&tenant=`, the code of a tenant | 200, one page of `LogLine`, the newest first | |

The access `system` needs the token of a system administrator (`aud` `cargopilot-system`), which opens nothing else. Every other
access but `public` needs the token of a tenant's user. A token of the other kind answers 401 `unauthenticated`.

Callers reach the list through the gateway, which passes on `/api` only and refuses a revoked session with 401
`unauthenticated` ([ADR 0008](decisions/0008-gateway-and-token-revocation.md)). It adds 502 and 504 `unavailable`, when the
application does not answer or is too slow.

Outside this list only `GET /actuator/health` answers, and in development the Swagger page at `/`
([ADR 0018](decisions/0018-openapi-per-module.md)). Anything else is refused.

## Bodies

- Success: `{ "data": ..., "meta": { "page", "size", "total" } | null }`.
- Refusal: `{ "status", "code", "message", "detail", "fields": [{ "name", "code", "message" }] }`. `message` is for the user, in the
  language of `Accept-Language`, or English when it is not one of `/api/languages`. Programs read `code`. `detail` is English, for developers.
- A time in a request: epoch milliseconds. In an answer: `{ "epoch": 1766480400000, "local": "2025-12-23T04:00:00-05:00", "zone": "America/Toronto", "offset": "-05:00" }`
  ([ADR 0014](decisions/0014-time-and-office-time-zone.md)).

## Bodies of offices, users and roles

| Name | Fields |
| --- | --- |
| `Office` | `{id, code, name, timeZone, activeUsers, active, version}`. `timeZone` is a name such as `America/Toronto`; an offset is refused |
| `Language` | `{code, name, default}`. `name` is in the language itself, `default` is true for one. A `language` or a key of `names` that is not in this list is refused at its field with `SupportedLanguage`; a name that is stored in another one stays ([ADR 0029](decisions/0029-languages-by-configuration.md)) |
| `User` | `{id, loginId, displayName, email, office, roles, language, active, version}`. `office` is `{code, name, timeZone}`, `roles` are `{code, name}`. A request names both by code |
| `Role` | `{id, code, name, system, version}`. A `system` role has every control and cannot be changed |
| `RoleControls` | `{role, controls}`. `controls` are `{code, name, programCode, programName, given, shared}` of the whole package, in the order of the menu. `shared`: another button of the screen needs the same right. |

- `email` may be null only when `active` is false. The `office` must exist and be active.
- The link is in this one answer and nowhere else. Nobody can make one for a user who has more rights than they have.
- Saving a control of a screen also gives the one that opens it.
- A control that the package lost is not shown. The role keeps it without effect, whatever is saved.
- After the end of the subscription offices, users and roles are read only: 403 `subscriptionReadOnly`, later `subscriptionEnded`. Making a user
  inactive and making a link still work.

## Body of locations

`Location` is `{id, code, name, country, kinds, timeZone, active, version}` ([Locations](locations.md#calls)). `country` may be absent when the code is a UN/LOCODE.

## Bodies of the menu

`MenuEntry` is in [Menu and programs](menu-management.md#bodies).

- `parentCode`, `name`, `names`, `icon`, `sortOrder` and `hidden` may each be absent or null: that field stays as it is. A value equal
  to the layer before removes the own one.
- A code that nobody has makes an area or group. It starts with `X_` in a company and with `S_` in the standard, then 2 to 20 of `A-Z0-9`.
  `parentCode` (not for an area), `name` and `sortOrder` are then required.
- `version` is that of the own values, null while there are none.
- `code` of a `group` in `/api/context` and `/api/programs` has its area in front, `MDM_CMP`, as in `MenuEntry`.
- After the end of the subscription the menu is read only, as offices are.

## Bodies of choice lists

`ChoiceList` is `{code, name, kind, screens}`: `kind` is `OPEN` or `FIXED`, and `screens` are the names of those that use it. A list whose screens the company
does not have is left out, and answers 404. `Choice` is `{id, code, name, names, sortOrder, active, product, remark, version}`. The refusals of a row are in
[Choice lists](choice-lists.md#saving-a-list).

## Body of settings

`Settings` is `{place, values, popups, columns, ownColumns, columnsLocked, choices, labels}`, already decided between the levels ([Settings](settings.md)).
`values` are by name, `popups` hold the values of each popup when this screen opens it, and `columns` are `{name, width, hidden, fixed}` in
order. A `fixed` column cannot be hidden. `ownColumns` is true when the caller arranged them. `choices` are by field, `{partnerGroup: [{code, name, active}]}`, in
their order and named for the reader, inactive ones too. It is `{}` for a screen without such a field.
`labels` are by field or column, `{taxId: "VAT number"}`: only what the company renamed, in the language of the caller. With `columnsLocked`, `columns` are those of the
company for everybody.

`OptionSubject` is `{place, label, options}`, and each option `{name, label, help, type, choices, min, max, initial, value, screens}`: what a
company can set for all its users. `type` is `boolean`, `number`, `text`, `choice`, `country` or `time-zone`; the last two take an empty text for none.
A field of a form is `field.{name}.use` or `field.{name}.initial` ([values](settings.md#how-a-field-is-set-task-4)). `value` is null while the company follows `initial`, the value of the product. `screens` are
`{code, name, value}`, those that share the option, with a `value` where one differs. A screen outside the package is left out.

Two more types belong to a screen with columns or fields ([Set up this screen](screen-setup.md#the-contract)). `columns` is the arrangement, `[{name, width, hidden}]`, with every column of
today; only this option also has `locked`, whether users follow it, and `columns`, `[{name, label, fixed}]`. `label.{field}`, of the type `label`, is the name of a field and its
column by language, `{"en": "VAT number"}`; `initial` is ours in every language. Where the company renamed a field, each `label` here says both: "VAT number (Tax ID)".

`OptionFile` is the [configuration file](settings-file.md#the-file). `Compared` is `{version, differences, leftOut}`: each difference is
`{place, placeLabel, name, label, type, now, then}`, where null means no value of its own, and `leftOut` names what the product or the package no longer has, also a part of an
option: `MDM_CMP_PTN columns: fax`. A difference of the type `columns` has `nowLocked`, `thenLocked` and `columns` too, as in `OptionSubject`. An entry of the file has `locked` when it is true.

A list that is asked for without `size` has the rows that the company set for its screen; the `50` above is the value of the product.
The history of one record always has 50.

## Bodies of the system calls

| Name | Fields |
| --- | --- |
| `Customer` | `{id, code, name, contact, state, tenants, version}`. `tenants` counts them, in any state |
| `Package` | `{id, code, name, maxUsers, programs, tenants, version}`. `programs` are codes; `tenants` counts those that have it today |
| `Program` | `{code, name, names, active, fixed, own, reserved, sold, page, packages, controls, version}`. An `own` one was added by the system administrator. A `reserved` one is a code that the product keeps for a screen that is not built: not `active`, not `sold`, without `controls`, and `version` is null. PUT and DELETE of its code answer 404; POST adds it.  `name` is the main one, `names` those by language, `packages` counts those that have it, `controls` are `{code, name, names}`, named the same way. A `fixed` one cannot be turned off. One that is neither `sold` nor `reserved` belongs to every company, so a package cannot have it |
| `StartingRights` | `{role, controls, version}`. `role` is `{code, name}`, `controls` as in `RoleControls`, of every program |
| `TenantRow` | `{code, name, customerName, country, packageName, endsOn, state}`. `packageName` and `endsOn` are null without a subscription in force today |
| `Tenant` | `{code, name, customerCode, customerName, country, currency, timeZone, language, state, stateReason, connection, subscriptions, version}`. `subscriptions` are `{id, packageCode, packageName, startsOn, endsOn}`, the newest first |
| `Connection` | `{host, port, databaseName, username, password, poolSize}`. An answer never has `password` |
| `LogLine` | `{id, at, by, action, tenantCode, before, after}`. `before` and `after` are flat objects, or null |

- A tenant cannot have the code `new`. `timeZone` is a name such as `Asia/Ho_Chi_Minh`; an offset is refused.
- "Today" is the date in the time zone of the tenant.
- A subscription closes an open-ended one the day before it starts, when that one began earlier. Any other overlap is refused.
- Why a database cannot be used is one of five reasons, in the language of the caller, in `message` and in `stateReason`. What the driver
  said is in the log of the server only.
- The database of a tenant and its user must exist: no call creates them.

## Saving twice

Every `POST` that creates a record, saves a table, or confirms, issues or cancels an order needs the header `Idempotency-Key`, a new UUID for each save. The same key with the same body gets the first answer
again for 24 hours, and nothing runs twice ([ADR 0023](decisions/0023-saving-twice.md)). These calls have `@Once` in their controller.

## By which settings a form was drawn

A form that follows options sends the choices by which it was drawn, such as `Seen-Choices: bl.tax=VAT,bl.number=TYPED`. When another one counts by now the save, or the deletion, is refused with 409 `settingsChanged`. An option that the save does not read is not
compared. A call without the header is not asked, except for a record whose screen cannot open without the settings: so far the demo bills of lading, `POST`, `PUT` and `DELETE /api/demo-bls`. There every choice that the answer about a
record has in `choices` must be named, or nothing is saved or deleted and the answer is 409 `settingsMissing` ([ADR 0040](decisions/0040-options-on-screens.md), point 7).

## General refusals

| Status | `code` | When |
| --- | --- | --- |
| 400 | `validation`, `malformed`, `badRequest` | A field, the body or the request itself is wrong |
| 400 | `idempotencyKeyMissing` | The call creates something, and came without a UUID in `Idempotency-Key` |
| 401 | `unauthenticated` | No valid access token |
| 403 | `programOff` | The system administrator turned the program off, for every company |
| 403 | `notInPackage` | The package of the company does not have the program the call belongs to |
| 403 | `subscriptionReadOnly` | The subscription ended at most 14 days ago: reading works, saving does not |
| 403 | `subscriptionEnded` | The subscription ended longer ago |
| 403 | `forbidden` | The permission is missing, or the address is not in the list |
| 409 | `settingsChanged` | The header `Seen-Choices` names another choice of an option than the one that counts for the record. Only creating, changing and deleting one record looks at it |
| 409 | `settingsMissing` | `Seen-Choices` is missing, or does not name every choice that counts, for a record that asks for them. The same three calls |
| 409 | `savedBefore` | The key was used already, with another body: the earlier save went through |
| 405, 413, 415 | `methodNotAllowed`, `tooLarge`, `unsupportedMediaType` | |
| 500 | `internal` | A fault of ours. The log has it under the `X-Trace-Id` of the answer |
| 503 | `unavailable` | The database is down or too busy, or a session cannot be checked or revoked because Redis is down |

## For load and penetration tests

| API | Load | Attack to try |
| --- | --- | --- |
| `login` | Slow on purpose: bcrypt costs CPU. Measure it alone | Guessing passwords. A login locks for 15 minutes after five failures. **Not limited: many logins from one address** |
| `refresh` | | Using one token twice, also at the same moment: the whole session must end |
| `logout`, `logout-everywhere`, `users/{loginId}/sessions` | | The access token of an ended session, at once and by way of the gateway: 401. A login of another company |
| `context` | Called on every page load | A changed token, one of another company, one that expired |
| `menu` | Read by `context` each time | Without `menu:write`. A parent that is a screen, or in another company. Hiding the menu's own screens |
| `partners` list | The heaviest read: `%text%` has no index. Try a large tenant and the last page | Text that is SQL, `size` above 200 |
| `partners/{id}` | | The number of a record of another company: 404, never its data |
| `tenants/connection-test`, `tenants/{code}/connection` | Each opens a connection to an address the caller names | Using it to look for servers: the reason is one of five, each test is in the log |
| `partners` write | Two users on one record | Calling without the button, as a user who may only read; sending `id` or `createdBy` |

No load or penetration test has been run yet.
