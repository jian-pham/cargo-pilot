# Choice lists

- **Status:** Draft (2026-12-28), waiting for the owner

## Goal

A **choice list** is what a field offers in its dropdown: packages, reasons, kinds of document. The administrator of a company adds and names
the choices without a release. Existing forwarding systems call the two halves "master code" (the list) and "sub code" (one choice).

Example: the list "Cancel reason" has the choices "Customer cancelled" and "No space". The company adds "Price too high", and the next form offers it.

## What goes wrong in existing forwarding systems

Seen in one of them, as observations about design:

| Seen | Answer here |
| --- | --- |
| One pair of tables holds real lists, states that the code acts on, special rights, time zones and connection settings | Only what a person chooses in a field is a choice list |
| The company's administrator may change every list, also those the code depends on. A renamed state once had to be put right with SQL | Two kinds of list, and the code of a choice is fixed |
| A free remark on a choice is read by programs: as hours of a time zone, as a colour, as a setting | A remark is for people. What the code needs is a field with a type |
| A choice can be deleted without asking whether a record uses it | A used one is only made inactive |
| Names in one language, two screens for one thing | Names by language, one screen |

## Not included

- Things with facts of their own: partners, locations, currencies, tax rates, charge codes. Each has a screen of its own.
- States that a program acts on, such as "confirmed". They are in the code; a company does not add one.
- Countries and time zones, which follow an international standard.
- [Rights](roles-and-permissions.md), [options](tenant-options.md) and connections to other systems.
- Lists that a company invents: no field would show them.

## Two kinds of list

The product declares every list and says which fields use it.

| Kind | Example | A company may |
| --- | --- | --- |
| **Fixed**: the code acts on the choices, or a standard sets them | Freight terms (prepaid, collect) | Rename, order, hide |
| **Open**: only people read them | Cancel reason | The same, and add its own |

## Data

| Object | Fields and rules |
| --- | --- |
| List | Code, names, kind, the fields that use it. From the product |
| Choice | Code: capitals, digits and `-`, up to 20, unique in its list. Name, up to 100, and names in other languages. Order. Active. Remark. Whether it came with the product |

## States and rules

1. A new company starts with the choices of the product. Each company has its own; a change never reaches another.
2. The code of a choice never changes. A record keeps the code and shows the name of today.
3. In the reader's language when there is a name in it, else the main name.
4. An inactive choice is not offered any more. A record that has it still shows it, and can be saved without choosing another.
5. A choice that the company added can be deleted while nothing uses it. Otherwise it is refused, with the advice to make it inactive.
   One of the product is never deleted.
6. A fixed list takes no new choice, also not by a direct call. It keeps at least one active choice.
7. A release can bring a new choice. It is added to every company, and does not change what a company renamed, ordered or hid.
8. The backend refuses a code that is not in the list, and an inactive one unless the record already had it.
9. A list whose screens are not in the package is not shown. Its choices stay.
10. A change counts from the next time a form is opened. Every change is in the [history](history.md).
11. Which choice a new record starts with is an [option](tenant-options.md) of the field, not a mark on the choice.

## Screen

One screen, "Choice lists": the lists on the left, the choices of the chosen one on the right, edited cell by cell and saved as a whole, as other tables.
The list of all screens already has "Master codes" (`ADM_SYS_MCD`) and "Sub codes" (`ADM_SYS_SCD`), both not built. The first becomes this
screen with a new name, the second is taken out of the menu.

## Permissions

`choice-list:read` and `choice-list:write`. Only `ADMIN` has them at first. A form needs neither: whoever may open it gets the choices of its fields.
The system administrator sees no company's choices.

## Acceptance criteria

- **AC-1** Given two companies, when one adds or renames a choice, then the other's list is unchanged.
- **AC-2** Given an open list, when a choice is added, then a form opened next offers it, in its order.
- **AC-3** Given a fixed list, when somebody adds a choice, also by a direct call, then it is refused.
- **AC-4** Given a choice in use, when it is deleted, then it is refused; when it is made inactive, then new records do not offer it.
- **AC-5** Given a record with an inactive choice, when it is opened, then its name is shown, and saving another field succeeds.
- **AC-6** Given a choice with names in English and Vietnamese, then each user reads it in their language.
- **AC-7** Given a code that is not in the list, when a record is saved with it, then it is refused and the field is named.
- **AC-8** Given a user without `choice-list:write`, when they call the change directly, then it is refused.
- **AC-9** Given a renamed choice, then the history shows who, when and both names, and records still have the same code.
- **AC-10** Given a company that renamed a choice, when a release adds another one to the list, then the new one appears and the name of the company stays.

## Open questions

1. **Is "Choice lists" the name?** Recommended: yes, "Danh sách lựa chọn" in Vietnamese. "Master code" says nothing to a new user.
2. **One screen instead of two?** Recommended: yes. A choice is never looked at without its list.
3. **Who changes them?** Recommended: the company's `ADMIN`. The product, by a release, says which lists exist and which are fixed.
4. **Which list comes first?** No screen of today has a field for one: the kinds of a location are states that the code acts on. Recommended: build this with the
   first field that needs it, to have something to try. A candidate without shipment is "Partner group", a new field of trade partners.
