# Locations: design

- **Status:** Approved (2026-12-24)
- **Business:** [Locations](../01-business/locations.md), approved
- **Module:** `master`, `src/modules/master/location`
- **Rules of the system administrator** count for a location: which fields they can ask is in [Logic](logic.md#how-a-rule-is-worked-out)

## Tables

`master.location`, in the database of each company, with the columns of `BaseEntity` and:

| Column | Type | Rule it protects |
| --- | --- | --- |
| `code` | `varchar(10)`, not null, unique | AC-2. A check allows two capital letters and three of A to Z and 2 to 9, or `X-` and 2 to 8 of A to Z and 0 to 9 (rules 2 and 3) |
| `name` | `varchar(100)`, not null | |
| `country` | `varchar(2)`, not null | A check: the first two letters of the code, unless the code starts with `X-` |
| `seaport`, `airport`, `inland` | `boolean`, not null | A check: at least one is true, and with `X-` only `inland` (rule 2) |
| `time_zone` | `varchar(50)`, not null | The backend checks the name: the database cannot |
| `active` | `boolean`, not null, true | Rule 4. There is no call that deletes |

Three columns and not a list of kinds in one: the kinds are few, each check is one line, and the history shows which one changed.
No index besides the unique one: a company has hundreds of locations, not millions.

### What a company starts with

The migration of `master` that makes the table also fills it, so new and existing companies get the same 56 places (AC-12). Code and kinds
follow UN/LOCODE; the names are shortened and the time zones are ours.
**S** is a seaport, **A** an airport.

| Time zone | Places |
| --- | --- |
| `Asia/Ho_Chi_Minh` | `VNHPH` Haiphong SA, `VNSGN` Ho Chi Minh City SA, `VNCLI` Cat Lai S, `VNCMT` Cai Mep S, `VNDAD` Da Nang SA, `VNHAN` Hanoi SA |
| `Asia/Shanghai` | `CNSHG` Shanghai S, `CNNBG` Ningbo S, `CNYTN` Yantian S, `CNQDG` Qingdao S, `CNTXG` Tianjin Xingang S, `CNXMG` Xiamen S, `CNPVG` Shanghai Pudong Airport A, `CNCAN` Guangzhou Baiyun Airport A |
| `Asia/Hong_Kong` | `HKHKG` Hong Kong SA |
| `Asia/Taipei` | `TWKHH` Kaohsiung SA, `TWKEL` Keelung S, `TWTPE` Taipei SA |
| `Asia/Seoul` | `KRPUS` Busan SA, `KRICN` Incheon Airport A |
| `Asia/Tokyo` | `JPTYO` Tokyo SA, `JPYOK` Yokohama SA, `JPUKB` Kobe SA, `JPNRT` Narita Airport A |
| `Asia/Singapore` | `SGSIN` Singapore SA |
| `Asia/Kuala_Lumpur` | `MYPKG` Port Klang S, `MYTPP` Tanjung Pelepas S |
| `Asia/Bangkok` | `THLCH` Laem Chabang S, `THBKK` Bangkok SA |
| `Asia/Jakarta` | `IDJKT` Jakarta SA |
| `Asia/Manila` | `PHMNL` Manila SA |
| `Asia/Kolkata` | `INNSA` Nhava Sheva S |
| `Asia/Colombo` | `LKCMB` Colombo SA |
| `Asia/Dubai` | `AEJEA` Jebel Ali S |
| `Australia/Sydney` | `AUSYD` Sydney SA |
| `Europe/Amsterdam` | `NLRTM` Rotterdam SA |
| `Europe/Brussels` | `BEANR` Antwerp SA |
| `Europe/Berlin` | `DEHAM` Hamburg SA, `DEFRA` Frankfurt am Main SA |
| `Europe/London` | `GBFXT` Felixstowe S, `GBLHR` London Heathrow Airport A |
| `Europe/Paris` | `FRLEH` Le Havre SA, `FRCDG` Paris Charles de Gaulle Airport A |
| `Europe/Madrid` | `ESVLC` Valencia SA |
| `Europe/Athens` | `GRPIR` Piraeus S |
| `America/Los_Angeles` | `USLAX` Los Angeles SA, `USLGB` Long Beach SA, `USSEA` Seattle SA |
| `America/Chicago` | `USHOU` Houston SA, `USORD` Chicago O'Hare Airport A |
| `America/New_York` | `USNYC` New York SA, `USSAV` Savannah SA, `USJFK` New York JFK Airport A |
| `America/Vancouver` | `CAVAN` Vancouver SA |
| `America/Toronto` | `CAMTR` Montreal SA, `CATOR` Toronto SA |

Each code was looked up on 2026-12-24 in a public copy of UN/LOCODE, not in the original of the UNECE. In China a port and an airport
often have a code each, such as `CNSHG` and `CNPVG`.

## Calls

| Method | Path | Access | Request | Answer | Refusals |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/locations` | `location:read` | `?q=&kind=&active=&page=0&size=50` | 200, one page of `Location`, by code | |
| GET | `/api/locations/{id}` | `location:read` | | 200 `Location` | 404 `notFound` |
| GET | `/api/locations/{id}/history` | `location:read` | `?page=0&size=50` | 200, one page of changes, newest first | 404 `notFound` |
| POST | `/api/locations` | `location:write` | `{code, name, country, kinds, timeZone}` | 201 `Location` | 409 `conflict` |
| PUT | `/api/locations/{id}` | `location:write` | `{name, country, kinds, timeZone, active, version}` | 200 `Location` | 404 `notFound`, 409 `staleVersion` |

`Location` is `{id, code, name, country, kinds, timeZone, active, version}`. `kinds` holds one or more of `SEAPORT`, `AIRPORT` and
`INLAND`. All five calls belong to the program `MDM_LOC_LCN`.

- `country` may be absent with a UN/LOCODE. One that differs from the code is refused, not corrected.
- `PUT` takes no code, so nothing can change it (AC-6).
- A wrong form, country, combination of kinds or time zone is a 400 `validation` that names the field (AC-3, 4, 5). No new error code is needed.
- `q` looks in code and name, and in the name of the country in the language of the caller: `viet` finds `VNHPH`. The country names come from Java.
- A field for a port calls the list with `kind=SEAPORT&active=true` (rule 5, AC-7).

## Screens

`MDM_LOC_LCN`, area Master data, group of places. A list, and beside it one location
([ADR 0026](decisions/0026-where-a-record-opens.md)) with details and history. It is changed there and not in its
row, as offices are: it has a history, and its fields depend on each other.

- **List**: code, name, country, kinds, time zone, active. Above it the search, the kind and whether active; all three stand in the address. Users arrange its
  columns, and a company sets the rows on a page, as for partners.
- **Form**: code, name, country, kinds as three boxes, time zone, and active for one that exists. Below the time zone stands the time there now, as for offices.
- Typing `VN` as the start of a UN/LOCODE fills the country and locks it. With `X-` the country is chosen, and only the inland box can be ticked.
- When the country has one time zone it is filled in, unless one was chosen. The browser knows them; one that does not suggests nothing.
- Another time zone for an existing location asks first (rule 7).
- Without `location:write` there is no button to add or edit (AC-10).
- At `/system` nothing is built: a system administrator never sees the data of a company. The screen appears there by itself in the lists of programs,
  the standard menu, packages and starting roles.

## Rights and the menu

- `MDM_LOC_LCN` gets its path and permission, which takes it out of hiding in the menu. `location:read` and `location:write` become its controls, in `platform` and,
  with the program itself, in `catalog`. The two lists must be equal, or no company is served.
- Every package that holds `MDM_CMP_PTN` gets the program too. Otherwise nobody would see it before a system administrator opened each package.
- Every role that holds `partner:read` gets `location:read`, and the same for `write`; in existing companies and in the starting roles. This also covers roles that a
  company made itself.

## Between modules

`master.api` gets `LocationLookup` with `find` and `findAll`, and `LocationRef` `{id, code, name, country, seaport, airport, inland, timeZone, active}`, as `PartnerLookup` has. A
shipment will keep the id and check kind and active itself. Until then only a test calls it.

What two modules now need moves to the common part instead of being copied: the list of countries with its names and the clock of a time zone
(`src/common`), and the check of a country (`common`).

## Rejected alternatives

- **A table of countries.** ISO 3166 is known to Java and to the browser, and nothing is stored about a country yet.
- **One list for all companies in the catalog.** A company could not add its depot or stop using a port, and no module's data may lie outside the
  company's database.
- **The starting list as a file that is read at the start.** A migration runs once and is seen in the same history as the table.

## Risks

- The starting list is in every database once released. A mistake is corrected with another migration, which must not undo what a company changed.
- Giving rights to existing roles changes them without their administrator. It is only reading and writing this one list, which holds no secret.
- Names of countries can differ slightly between Java and the browser, so a search may miss a name that is on the screen.

## Tasks

- [x] 1. Table, starting list, calls, history texts and `LocationLookup`, with program, controls, packages and roles (AC-1 to 12, the last in a new and in an
  existing database)
- [x] 2. Move the countries and the clock to the common part, with no change on any screen
- [x] 3. Screen, texts in both languages, stories, E2E (AC-1, 5, 7, 8, 10, 11)

## Answered by the owner on 2026-12-24

1. The port of Shanghai is `CNSHG`, as the standard says. UN/LOCODE has `CNSHG` for the port and today gives `CNSHA` to Hongqiao airport. From experience, not checked, many
   carriers still write `CNSHA` for the port. What a carrier expects in an EDI message is translated there, for
   each carrier, when that is built.
