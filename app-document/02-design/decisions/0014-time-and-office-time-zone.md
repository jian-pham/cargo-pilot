# 0014. Time is an epoch number, shown in the time zone of the user's office

- **Date:** 2026-12-23
- **Status:** The owner asked for epoch time and for the time zone of the user's office. The rest is a proposal, waiting
  for the owner. The backend's part is built. The frontend shows such times in the
  history and the log of `/system`; no form enters one yet.

## Context

Each user belongs to one office, and offices are in different time zones: Toronto and Vancouver in one company. Two people
must mean the same moment, and each must read it on their own office's clock, whatever the laptop is set to.

When this was written, the database stored moments as `timestamptz` and Java held them as `Instant`, both in UTC, which is right.
No API returned a time, no office existed, and the frontend has `Asia/Ho_Chi_Minh` written in its code.

## Decision

1. **Three kinds of time. A field is one of them and its name says which.**

| Kind | Example | Database | API | Shown |
| --- | --- | --- | --- | --- |
| A moment, `...At` | Created, saved, sent | `timestamptz` | Epoch milliseconds in a request. An answer adds the office's clock, see 3 | On the clock of the user's office |
| A calendar date, `...Date` | Invoice date, due date | `date` | Text `2026-12-23` | As it is, never converted |
| A time at a place | Departure from Shanghai | `timestamptz`, and the time zone of the place | Epoch milliseconds and the zone | On the clock of the place, zone named |

2. **An office has a time zone**, mandatory, as an IANA name such as `America/Toronto`. An offset such as `-5` is refused: it
   is wrong for half of the year where summer time exists.
3. **The backend puts each moment on the clock of the user's office**, as the owner asked:
   `{ "epoch", "local", "zone", "offset" }`. `epoch` is for comparing and sorting, `local` is ISO text with the office's offset.
   `offset`, such as `+07:00`, stands alone too, as the owner asked: it is worked out for that moment, never stored. The
   frontend only chooses the look, such as day before month. `GET /api/context` returns the office with its time zone, so the
   server rendering and the browser agree. The time zone of the device is never used.
4. **What a user types is read on the office's clock** and sent as epoch milliseconds. An hour that summer time skips is
   refused; an hour that happens twice means the first one.
5. **"Today", a day filter and a day's report start at midnight in the office.** The backend works out the limits from the
   user's office. It takes the office from the user, never from the request.
6. What leaves the company, such as a printed invoice or an EDI message, uses the office of the document, not of the reader.

## Rejected alternatives

- **ISO text with an offset.** Easier to read in a log. The owner chose numbers; both name the same moment.
- **Epoch seconds.** JavaScript and Java both work in milliseconds, and mixing the two gives dates in 1970.
- **Storing epoch numbers in the database.** `timestamptz` already is a moment in UTC, and can be read, compared and grouped
  by day in SQL. Only the API uses the number.
- **Sending calendar dates as epoch.** An invoice of the 23rd would become the 22nd for an office further west.
- **The time zone of the company or of the device.** The first is wrong for a company with several offices, the second for
  anybody who travels.

## Consequences

- The backend needs an `office` table with a time zone, `office_id` on the user, and the office in `/api/context`.
- Jackson needs its own rule for `Instant`. Its general switch for numbers would also turn calendar dates into arrays.
- The table of ports needs a time zone for each port, as an IANA name, mandatory. Without it a departure has no clock.
- A day is not always 24 hours. The end of a day is the next midnight in the zone, worked out by `ZonedDateTime`, not by adding.
- When a user moves to another office, old records show on the new office's clock. The moments do not change.

## Open questions

1. Is departure and arrival shown on the clock of the port? **Recommended: yes**, as schedules and bills of lading do.
   [shipment.md](../../01-business/shipment.md) calls ETD and ETA dates. If the answer is yes, it must say date and time at the port.
2. Can a user belong to several offices? The owner said one. The roles proposal lets a role cover several; the clock then
   still follows the user's own office.
