# 0028. A main name, and others by language in one column

- **Date:** 2026-12-24
- **Status:** Proposed. The owner asked for a main name with the others as JSON in one column and without another table. Built that way;
  the details wait for approval.

## Context

Areas, groups, programs and their buttons had two columns, `name_en` and `name_vi`. A third language would need a migration in the
database of every tenant and a new field in every call and form.

## Decision

1. **`name` is the main name.** It is required, and shown whenever there is none in the language of the reader. For the product it is English.
2. **`names` holds the others**, `jsonb` by language: `{"vi": "Đối tác", "ja": "取引先"}`. A key is a language of two letters, a value
   is not blank and has at most 100 characters. The backend checks that; the database only checks that it is an object.
3. **The language of the reader** is that of the page, which the user chose. A language the interface itself does not have can
   already be written; it counts once the interface has it.
4. **Layers merge by language.** The standard may change `vi` and a tenant `ja`: both count. A language that is taken away
   follows the layer before again ([Menu and programs](../menu-management.md)).
5. **Administrators write the names as JSON** in one field.
6. Names that a tenant gives its own records, such as partners and offices, are not touched. They have one name.

## Rejected alternatives

- **A column for each language**, as before. Every language is a migration in every database.
- **A table of translations**, a row for each language. Clean for large texts, but a join in every read of the menu. The owner did not want one more table.
- **Everything in the JSON, the main name too.** Then nothing guarantees that a name exists, and it cannot be required by the database.
- **Keys in the message files of the frontend.** An administrator could then not change a name.

## Consequences

- The migrations `catalog/V16` and `platform/V18` move the names and drop the old columns. An older backend cannot run on the new tables.
- The database does not stop a wrong language in `names`; only the backend does.
- Typing JSON is easy to get wrong. The form says so and shows an example. A field for each language can replace it without a change of the call.
