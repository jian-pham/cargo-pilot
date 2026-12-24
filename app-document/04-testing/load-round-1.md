# Load test, round 1: backend and frontend

- **Status:** Approved (2026-12-24)
- **State:** run on 2026-12-24 with commit 846093a. The results are below.

## Results

Machine: 32 CPU, 15 GB for Docker. Every run passed. No call failed, no company saw data of another, and no change was lost.

| Flow | Normal load, p95 | Target | Twice, p95 | Three times, p95 |
| --- | --- | --- | --- | --- |
| Sign in | 160 ms | 1000 ms | 191 ms | 1135 ms |
| Menu and rights | 31 ms | 200 ms | 52 ms | 985 ms |
| List, then one record | 30 ms | 200 ms | 57 ms | 998 ms |
| Create | 21 ms | 300 ms | 42 ms | 1451 ms |
| Change | 22 ms | 300 ms | 45 ms | 1446 ms |
| List page from the server | 55 ms | 800 ms | 1283 ms | 3281 ms |
| Open the list in a browser | 844 ms | 2500 ms | not measured | not measured |
| Open the menu, change tabs | 57 ms, 60 ms | 200 ms | not measured | not measured |

1. **Normal load: every target is met**, most of them with five times to spare or more.
2. **It gives way between twice and three times normal.** At twice, the calls are still fast, but pages from the server have a slow tail and
   38 of 2250 could not be started. At three times nothing meets its target: about 270 lists a second are done instead of 450, and k6
   could not start the rest, so the times above three times normal are only a sign of the direction.
3. **It comes back.** The smoke run passed at once after the stress.
4. **30 minutes at half load:** all targets met while tokens were renewed. The highest memory was that left by the stress run (application
   1.7 GB, gateway 1.3 GB, web 1.6 GB) and hardly rose. Only the highest value is kept, so a slow leak that stays below it would not be seen.

**First bottleneck: the search in a list, in PostgreSQL.** The database used 14 cores in the stress run, the application 7 and the gateway 3, and
all 20 connections of the two companies were in use (22 with the catalog). The search is `ilike '%text%'` on code and name, and runs twice for each list: once for the page, once
for the number of records. No index helps it, so every search reads the whole table. Tried on a copy with 18,000 partners: 11 ms for the page
and 15 to 23 ms for the count. The soak shows the same: at half the load a list was slower than at normal load (59 against 30 ms), because
the runs before had added partners.

What to do, not decided or built:

- A trigram index (`pg_trgm`) on code and name. A search that finds 111 of 18,000 took 2.5 ms in place of 23. It does nothing for a search
  that finds most of the table, as the one of this test does, so the test must search for something rarer as well.
- Counting only up to a limit, such as "more than 1,000", or not again for every page.
- More connections would not help: the database is what is busy.

The page from the server is the second: its slow tail at twice normal is not explained yet.

## What this round answers

1. Do the paths that every screen shares stay fast at the load we expect? They are sign-in, the menu, a list, a record, a save and
   a page made by the server.
2. At which load does the first part give way, and which part is it?
3. Does one company ever see the data of another under load?

It is a baseline for later rounds. It is not a promise about production: everything, k6 included, runs on one developer machine.
Shipment, freight and invoice are not built, so they are not in it. `/system` has few users and is left out.

## Targets

"Normal" is the load of the profile `load` as it stands. It stands in for a real number of users, which nobody knows yet.

| Flow | Path | Normal load | 95% faster than |
| --- | --- | --- | --- |
| Sign in | `POST /api/auth/login` | 2/s | 1000 ms, hashing is slow on purpose |
| Menu and rights | `GET /api/context`, as administrator (286 screens) and as viewer | 15/s | 200 ms |
| List, then one record | `GET /api/partners`, `GET /api/partners/{id}` | 150/s, two calls each | 200 ms |
| Create | `POST /api/partners` | 15/s | 300 ms |
| Change | `PUT /api/partners/{id}`, writes the history too | 5/s | 300 ms |
| List page from the server | `GET /u/0/en/MDM_CMP_PTN` | 15/s | 800 ms |
| Open the list in a browser | Playwright, one user while k6 runs | One at a time | 2.5 s to the largest content (LCP) |
| Open the menu, change tabs | Playwright, the same user | One at a time | 200 ms until it shows |

For all: more than 99% of the checks pass, no answer is a 5xx, and fewer than 10 iterations are dropped. A dropped iteration means
k6 could not keep the rate, so the times of that run do not count.

## Words, and where the numbers come from

| Word | Means |
| --- | --- |
| Smoke test | A few calls, to see that the script and the application work at all |
| Load test | As many calls as on a normal day. Is it fast enough? |
| Stress test | More and more calls. Where does it give way, and does it come back? |
| Soak test | A moderate load for a long time. Finds what only time shows: memory that grows, connections that are not given back |
| p95 | 95% of the calls were faster than this. An average hides the slow ones |
| Throughput | Calls answered in a second |

ISO/IEC 25010 names what to look at: response time, use of resources, and capacity. It gives **no numbers**; each project sets its own.
The limits for LCP (2.5 s) and for the answer to a click (200 ms) are Google's Core Web Vitals. The others are our judgement of what
is good for an application used at work, and are to be corrected after the first measurement.

For scale: 200 people who each do something every 10 seconds are 20 actions a second. The 150 a second of the list are far above that.

## Automatic tests

Each run passes or fails by itself, through the exit code. Nobody has to read a chart to know the result.

| Test | Passes when |
| --- | --- |
| The flows above | Every target is met |
| Companies stay apart | Each answer in a run with `acme` and `globex` together holds only records of its own company |
| Two people save one record | One gets 200, the other 409 `staleVersion`, and no change is lost |
| Recovery | After the stress run, the smoke run passes within one minute |

## Runs

| Run | Load | Length | When |
| --- | --- | --- | --- |
| Smoke | A few calls each second | 10 s | Every pull request, after E2E. In CI it checks answers only, because shared runners have uneven times |
| Load | Normal | 45 s, three times, the median counts | By hand, before a release |
| Stress | From normal to four times normal, in steps | 5 min | Once in this round, and after a change to pools or the gateway |
| Soak | Half of normal | 30 min, longer than the 15 minutes of an access token, so tokens are renewed | Once in this round |

## How to run it

In `app-testing`, after `pnpm install`. Docker and Node are enough; k6 comes as an image.

| Command | Does |
| --- | --- |
| `pnpm run load:round` | Everything: starts the stack, warms it, load, stress, recovery, soak, and removes the stack. About 45 minutes |
| `pnpm run load:up`, `pnpm run load:down` | Starts the stack of its own on http://localhost:3090 with 10,000 partners in each company; removes it with its data |
| `pnpm run load:smoke`, `load`, `load:stress`, `load:soak` | One run on that stack |
| `node load/run.mjs soak --quick` | Tries a script for 15 seconds a step. Writes no history |
| `pnpm run load:test` | Proves how results are judged, without any stack |

The rates and targets are in `load/plan.mjs`, which k6 and the judging both read. A run that is only for trying takes `--no-history`.
Stress ends well when nothing went wrong and no data was mixed up: missing a target there is the answer, not a failure.

## Conditions

- A stack of its own, with its own volumes, is thrown away after the run. The tests leave thousands of `K6-` partners and rows of
  history behind.
- 10,000 partners in each company. The seed has about 300, too few to show a slow query.
- Nothing else heavy runs on the machine. The version of the k6 image is fixed.
- During a run, the CPU and memory of each container and the connections of PostgreSQL are written down. Without them a slow answer
  has no cause.

Looked at first when a target is missed: the 10 connections of each company's pool, the size of the menu of an administrator, the
rows of history written by each save, the search in a list, and the check of the token in the gateway.

## History of runs

`load/history.csv` in `app-testing`, in git. The script adds one line for each flow of a load, stress or soak run, also when it failed:

`date, commit, run, flow, rate, p50, p95, p99, failed %, dropped, result, machine, note`

- Lines are added, never changed. `machine` is CPU and memory only, no name of a person or computer.
- The script refuses to write when there are changes that are not committed, so that a line always points to code that exists.
- It prints the difference from the last run of the same kind on the same machine. More than 20% slower is a warning, even when the
  target is still met.

## Tasks

- [x] 1. A stack of its own for load, 10,000 partners in each company, a fixed version of k6
- [x] 2. The new flows and the three automatic tests of correctness in k6
- [x] 3. The browser flows in Playwright, run beside k6
- [x] 4. `load/history.csv`, the comparison, and one command for a whole run
- [x] 5. Smoke in CI. Not seen there yet
- [x] 6. Run the round, write the results and the first bottleneck here

## Answered by the owner on 2026-12-24

The owner accepted the plan as proposed:

1. Round 1 stands for the rates in the table, not for a number of companies or people.
2. The targets in the table count.
3. Smoke may stop a pull request from the first day, because it checks answers and not times.
