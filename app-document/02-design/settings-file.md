# Configuration file and backups of the options: design

- **Status:** Approved (2026-12-24). What is built is ticked under [Tasks](#tasks).
- **Business:** [Options of a tenant](../01-business/tenant-options.md), rules 8 to 12, AC-7 to AC-10
- **Module:** `platform` in the backend; the screen "Options" (`ADM_SYS_OPT`) in the frontend
- **Builds on:** [Settings](settings.md), whose table `setting_value` stays the original

## In short

- The **file** is one JSON text with all options that the company changed. It is written from the table when somebody asks for it.
- A **backup** is such a file, kept in the company's own database: the last 8 weekly and the last 12 monthly ones.
- **Loading a file and restoring a backup are the same thing:** compare, show what would change, then change all of it or nothing.

```mermaid
flowchart LR
    screen["Screen: Options"] -->|one change| values[("setting_value<br/>the original")]
    values -->|asked for| file["File, downloaded"]
    values -->|"end of a week or month"| backup[("option_backup")]
    file --> compare["Compare:<br/>what would change"]
    backup --> compare
    compare -->|"confirmed, all or nothing"| values
    values --> screens["Every screen, by GET /api/settings/{place}"]
```

## The file

```json
{
  "format": 1,
  "tenant": "acme",
  "version": 12,
  "savedBy": "admin",
  "savedAt": "2026-12-24T03:15:00Z",
  "sections": {
    "block:list": { "page-size": { "value": 100 } },
    "MDM_CMP_PTN": { "page-size": { "value": 20 } }
  }
}
```

- A section is a place, as in `setting_value`: a block, a screen or a popup. `locked` comes beside `value` with the first call that sets it.
- **Only what differs from the product is in it.** With the defaults in the file, loading it would fix them, and the company would no longer
  follow the product when a default changes.
- `version` counts the changes of the company's options. `savedBy` and `savedAt` belong to the last one.
- It does not hold what users arranged for themselves, or passwords. A downloaded file has no values of screens outside the package. A
  stored backup has them, so that one made while a subscription was over does not look as if they had never been set.
- `format` changes when the shape does, so an older file can still be read or is refused with a clear reason.

## Tables

In the schema `platform`, in one migration with the next free number.

| Table | Columns besides those of every table | Rules |
| --- | --- | --- |
| `option_version` | `number` | One row for the company. `updated_by` and `updated_at` say who made the last change, and when. Each change of an option locks it and adds one, so two changes never get the same number |
| `option_backup` | `kind` (`WEEK` or `MONTH`), `period` (its first day), `content` `jsonb` | `kind` and `period` are unique together: a second one for the same week cannot exist |

`content` is marked `@NotInHistory`. Otherwise the history would keep every backup for ever.

## Making the backups

A job looks every hour at each company, as the one that looks after the history does.

1. The week from Monday to Sunday and the calendar month count, in the time zone of the company.
2. When the period that ended last has no backup, the job makes one. In the same transaction it deletes those beyond 8 weeks or 12 months.
3. If the application was off at midnight, the backup is made at the next look. It then holds the options of that moment, and `created_at` says
   so. Weeks that were missed entirely are not made up, because nobody knows any more what they were.
4. A failure in one company is a warning in the log, does not stop the others, and is tried again an hour later.

The time zone is in the catalog, so `TenantRegistry` in `common` gets a method that answers it.

## Comparing and restoring

| Found in the file | A file that is loaded | A backup |
| --- | --- | --- |
| Another tenant, or a `format` we do not know | Refused | Cannot happen, or refused |
| An option that is unknown, or a value that is not allowed | Refused, with each place and name | Left out and named: the product changed since, and one lost option must not spoil the rest |
| An option of a screen outside the package | Refused as unknown | Left out and named |
| Nothing about an option that is set today | It goes back to the default | The same |

- The answer lists each difference: place, option, value now, value then. The user confirms that list.
- Confirming sends the `version` that was compared. If somebody changed an option in between, the answer is 409 `staleVersion`.
- The values change in one transaction, each with its line in the history. The action itself is `RESTORE` in the log.
- Values of screens outside the package are not touched, so they are still there when the program is bought again.
- After the end of the subscription a file can still be downloaded, but nothing can be loaded or restored.

## Calls

| Method | Path | Permission | Body | Answer | Refusals |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/options/file` | `option:read` | | 200, the file | |
| POST | `/api/options/file/differences` | `option:write` | The file | 200 `{version, differences, leftOut}`, nothing is changed | 400 `validation`, 409 `fileOfAnotherCompany` |
| PUT | `/api/options/file` | `option:write` | `{file, version}` | 204 | The same, 403 `subscriptionReadOnly`, 409 `staleVersion` |
| GET | `/api/options/backups` | `option:read` | | 200 `[{id, kind, period, createdAt, version}]`, newest first | |
| GET | `/api/options/backups/{id}` | `option:read` | | 200 `{backup, file, compared}` | 404 `notFound` |
| POST | `/api/options/backups/{id}/restore` | `option:write` | `{version}` | 204 | 403 `subscriptionReadOnly`, 404 `notFound`, 409 `staleVersion` |

- The file comes in an `Envelope` like every answer. The browser saves its `data` as `options-acme-12.json`.
- The browser refuses a file above 256 KB. One with every option of today is far below 10 KB. A limit for every request belongs to the gateway,
  which has none yet.
- Downloading is `EXPORT` in the log. Comparing is not recorded, because it changes nothing.

## Screen

Below the options on `ADM_SYS_OPT`:

```text
File and backups                       [Download] [Load a file]
+----------------------+----------------------+---------+
| Period               | Made on              | Version |
| Week of 14 Dec 2026  | 21 Dec 2026 00:12    | 9       |
| November 2026        | 01 Dec 2026 00:12    | 7       |
+----------------------+----------------------+---------+

A backup opens beside the list, a loaded file in a dialog, both with:
  Rows on a page · Lists       now 100   then 50
  Rows on a page · Partners    now 20    then as above
  [Download today's options first]
  [Restore]   [Download]
```

- Without `option:write` there is no "Load a file" and no "Restore".
- When nothing would change, the text says so and there is no button to restore.
- `/system` gets nothing: the owner decided that system administrators neither see nor change these values.

## What differed from the business document

| Business document, as first written | Here | Why |
| --- | --- | --- |
| Rule 8: saving makes a new version of the file | Saving makes a new version number; the file is written when asked for | The same content from the same moment, and no copy that could differ from the original |
| Rule 9: a screen reads its section of the file, or the last one that could be read | A screen asks `GET /api/settings/{place}`, which reads the table | A second source could only be older. If the database is away, the screen's data is away too |

AC-7 holds: a screen gets its own section of the newest version and no other. The owner agreed, and rules 8 and 9 now say this.

## Rejected alternatives

- **Files on a disk or in object storage.** One more system to run, to secure and to back up, for 20 small texts for each company. Saving to
  the database and to a disk is also not one step, so a file could be half true.
- **YAML.** Easier to read, but it guesses types, and the browser would need a library for it.
- **Keeping every version.** The history already has each change with both values.
- **A signature against changes by hand.** An administrator may change these values on the screen anyway, and each value is checked.
- **Merging a file into the options of today.** The result would be neither the one nor the other, and nobody could say what comes out.

## Risks

- **These backups do not help when the database is lost,** because they are in it. They are for "put it back as it was last month". A lost
  database needs the backup of the whole database, which [is not built](../06-operations/README.md).
- **A wrong restore reaches everybody at once.** The list of differences comes first, and both places offer to download the options of today.
- **An option that is renamed** in the product is left out of old backups. The migration that renames it also changes `option_backup`.

## Tasks

- [x] 1. `option_version`, the file, its download, and the same options for two tenants kept apart (AC-1, AC-7)
- [x] 2. Comparing and loading a file, all or nothing (AC-10)
- [x] 3. The job and its table, with tests of a week, a month, a time zone, a missed night and what is deleted (AC-8)
- [x] 4. The list of backups, comparing and restoring (AC-9)
- [x] 5. The part of the screen, stories and E2E

## Answered by the owner on 2026-12-24

1. The backups stay in the company's own database. The first risk above is accepted until the whole database is backed up.
2. A screen reads the table and not a file.
3. A restored backup leaves out what the product no longer has, and names it.
