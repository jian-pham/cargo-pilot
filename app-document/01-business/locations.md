# Locations

- **Status:** Draft. Everything here is a proposal until the owner approves it.

## Goal

Staff choose the ports and other places of a shipment from one list instead of typing them. Every place has a time zone, so a departure
or an arrival can be shown on the clock of the place ([ADR 0014](../02-design/decisions/0014-time-and-office-time-zone.md)).
The list does not depend on whether the work starts from the bill of lading or from a shipment.

## Not included

- Screens for countries, states and lanes. The countries are the fixed list of ISO 3166.
- Terminals and berths inside a port, distances, transit times and maps.
- The three-letter IATA code of an airport. It comes with air freight.
- Importing a file, and following each new issue of UN/LOCODE.

## Data

| Field | Rule |
| --- | --- |
| Code | Required, unique in the company, never changes. The UN/LOCODE of the place: the country, then three characters, each a letter or a digit from 2 to 9, such as `VNHPH`. A place without one gets a code of the company, see rule 2 |
| Name | Required, up to 100 characters, as it is printed on documents: `Haiphong` |
| Country | Required, two letters of ISO 3166. Taken from a UN/LOCODE, chosen for a code of the company |
| Kinds | One or more of seaport, airport and inland place, such as a depot, a rail terminal or a warehouse |
| Time zone | Required, a name such as `Asia/Ho_Chi_Minh`. An offset such as `+7` is refused |
| Active | Yes for a new one |

## States and rules

1. Every company has its own list and changes only that.
2. The code of a company's own place starts with `X-`, then 2 to 8 capital letters or digits, such as `X-DEPOT1`. A UN/LOCODE has no hyphen, so the two are never
   confused. Such a place is an inland place only: a seaport or an airport needs its UN/LOCODE, because carriers and customs know it by that.
3. The system checks the form of a UN/LOCODE and that its country exists. It does not check that the code was really issued.
4. A location is never deleted, because records name it. It is made inactive: it can no longer be chosen, and records that have it keep it.
5. A field for a port offers active seaports only.
6. UN/LOCODE has no time zones, so a person chooses each one. The form suggests it when the country has only one.
7. Changing the time zone moves no departure that is already stored. The same moment then shows on another clock, so the form asks before saving.
8. The list is searched by code, name and country, and filtered by kind and by active or not.
9. Every change is logged: who, when, before and after.

## Permissions

The same roles as for trade partners.

| Permission | Roles at first |
| --- | --- |
| `location:read` | All |
| `location:write` | `ADMIN`, `OPERATOR` |

The screen is `MDM_LOC_LCN`, whose code and place in the menu exist already. A package sells it, as with trade partners.

## Acceptance criteria

- **AC-1** Given an operator, when they add `VNHPH` with a name, a kind and a time zone, then it is in the list with the country Vietnam.
- **AC-2** Given a code already in the company, when they save, then it is refused. Another company may have it.
- **AC-3** Given `VNH1H`, `HAIPHONG` or a country that does not exist, when they save, then it is refused and the field is marked.
- **AC-4** Given no time zone, or `+7`, when they save, then it is refused.
- **AC-5** Given `X-DEPOT1` as an inland place with a country, when they save, then it is stored. As a seaport it is refused.
- **AC-6** Given an existing location, when a call changes its code, then the code stays as it was.
- **AC-7** Given an inactive seaport, then a field for a port does not offer it, and a record that has it still shows it.
- **AC-8** Given the list, when they search `haip` or `VNH`, or filter by kind, then matching locations are shown by page.
- **AC-9** Given two users with one location open, when the second saves, then it is refused as stale.
- **AC-10** Given a viewer, then they read the list, see no button to add or edit, and a write call is refused.
- **AC-11** Given a changed location, then its history shows who changed what, and when.
- **AC-12** Given a new company, then it starts with the list of question 2.

The half of AC-7 about a record can be tested only when a record names a location.

## Open questions

1. One screen for all places, or a screen of its own for ports? **Recommended: one screen with kinds.** Haiphong is a seaport and has an airport, under one
   code, and would otherwise be kept twice. `MDM_LOC_PRT` then stays unused.
2. What does a company start with? **Recommended: about 50 seaports and airports that we choose, mostly in Asia, Europe and North America**, with time
   zones that we checked. The company adds the rest, and companies that exist already get the same list. An empty list makes the first day slow. All of UN/LOCODE is more than 100,000 places, nearly all never used, and
   without time zones. Its terms of use would also have to be read first: what we found about them is contradictory.
3. May a company add places without a UN/LOCODE? **Recommended: yes, as in rule 2.** Otherwise its own depot or warehouse cannot be chosen.
