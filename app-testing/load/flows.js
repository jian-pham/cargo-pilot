// The flows every screen shares, for k6. Start it with run.mjs, which also judges the answer: k6 itself only counts.
import { check } from 'k6';
import exec from 'k6/execution';
import http from 'k6/http';
import { Counter } from 'k6/metrics';
import { FLOWS, rateOf, RUNS, scenarioOf } from './plan.mjs';

const API = __ENV.API_URL;
const WEB = __ENV.WEB_URL;
const RUN = __ENV.RUN;
/** To try the scripts themselves: each step is short, and tokens are renewed soon. */
const QUICK = __ENV.QUICK === 'yes';
const steps = RUNS[RUN].map((step) => (QUICK ? { ...step, seconds: 15 } : step));
const TENANTS = ['acme', 'globex'];
const JSON_BODY = { 'Content-Type': 'application/json' };
/** Signs in again before the 15 minutes of an access token are over. */
const RENEW_AFTER = QUICK ? 5_000 : 12 * 60_000;

const serverErrors = new Counter('server_errors');
/** An answer that holds something of another company. One is too many. */
const mixedUp = new Counter('mixed_up');
const lostChanges = new Counter('lost_changes');

const scenarios = {};
const thresholds = {};
let start = 0;
for (const step of steps) {
  for (const flow of Object.keys(FLOWS)) {
    const rate = rateOf(step, flow);
    const name = scenarioOf(step, flow);
    scenarios[name] = {
      executor: 'constant-arrival-rate', exec: flow, startTime: `${start}s`, duration: `${step.seconds}s`,
      // Rates are whole numbers, so half a call a second is one in two seconds.
      rate: rate * 2, timeUnit: '2s',
      preAllocatedVUs: Math.max(3, Math.ceil(rate / 3)), maxVUs: Math.max(20, Math.min(400, rate * 2)),
      gracefulStop: '5s',
    };
    // Always true. k6 reports a metric for one scenario only when a threshold names it.
    thresholds[`http_req_duration{scenario:${name},measured:yes}`] = ['max>=0'];
    thresholds[`http_req_failed{scenario:${name}}`] = ['rate>=0'];
    thresholds[`checks{scenario:${name}}`] = ['rate>=0'];
    thresholds[`dropped_iterations{scenario:${name}}`] = ['count>=0'];
  }
  start += step.seconds + 5;
}
scenarios.stale = { executor: 'per-vu-iterations', exec: 'stale', vus: 2, iterations: 5, maxDuration: '60s' };

export const options = {
  scenarios, thresholds,
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'],
  setupTimeout: '60s',
};

function signInAs(tenant, loginId, tags = {}) {
  const answer = http.post(`${API}/api/auth/login`, JSON.stringify({ tenant, loginId, password: 'cargopilot' }), { headers: JSON_BODY, tags });
  return answer.status === 200 ? answer.json('data') : null;
}

/** Password hashing is slow on purpose and would hide everything else, so only the flow `signin` does it for each call. */
export function setup() {
  const users = [];
  for (const tenant of TENANTS) {
    for (const loginId of ['admin', 'viewer']) {
      const session = signInAs(tenant, loginId);
      if (!session) throw new Error(`${loginId} of ${tenant} could not sign in`);
      users.push({ tenant, loginId, token: session.accessToken });
    }
  }
  const records = {};
  for (const { tenant, token } of users.filter(({ loginId }) => loginId === 'admin')) {
    const pages = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((page) => http.get(`${API}/api/partners?q=LOAD-&page=${page}`, bearer(token)).json('data'));
    records[tenant] = pages.flat().map(({ id }) => id);
    if (records[tenant].length < 100) throw new Error(`${tenant} has no sample partners; run "node load/run.mjs up" first`);
  }
  return { users, records };
}

const bearer = (token, tags = {}) => ({ headers: { Authorization: `Bearer ${token}`, ...JSON_BODY }, tags });
const MEASURED = { measured: 'yes' };

/** Sessions of this virtual user alone, because a refresh token works once. Only the long run needs them. */
const own = {};
function tokenOf({ users }, tenant, loginId) {
  if (RUN !== 'soak') return users.find((user) => user.tenant === tenant && user.loginId === loginId).token;
  const key = `${tenant}/${loginId}`;
  const held = own[key];
  if (held && Date.now() - held.since < RENEW_AFTER) return held.token;
  let session = null;
  if (held) {
    const answer = http.post(`${API}/api/auth/refresh`, JSON.stringify({ tenant, refreshToken: held.refreshToken }), { headers: JSON_BODY });
    check(answer, { 'session is renewed': (r) => r.status === 200 });
    if (answer.status === 200) session = answer.json('data');
  }
  session ??= signInAs(tenant, loginId);
  if (!session) throw new Error(`${key} could not sign in`);
  own[key] = { token: session.accessToken, refreshToken: session.refreshToken, since: Date.now() };
  return own[key].token;
}

const turn = () => exec.scenario.iterationInTest;
const tenantNow = () => TENANTS[turn() % TENANTS.length];

function answered(response, status, what) {
  if (response.status >= 500) serverErrors.add(1);
  return check(response, { [`${what} is ${status}`]: (r) => r.status === status });
}

/** The sample partners carry the name of their database, and those made here the name of their company. */
function belongs(names, tenant) {
  const others = TENANTS.filter((other) => other !== tenant);
  if (names.some((name) => others.some((other) => name.includes(`(cargopilot_${other})`) || name.includes(`(${other})`)))) mixedUp.add(1);
}

export function signin() {
  const tenant = tenantNow();
  const response = http.post(`${API}/api/auth/login`, JSON.stringify({ tenant, loginId: 'ops', password: 'cargopilot' }), { headers: JSON_BODY, tags: MEASURED });
  answered(response, 200, 'sign-in');
}

export function menu(data) {
  const tenant = tenantNow();
  // Half by the administrator, whose menu has every screen.
  const loginId = turn() % 4 < 2 ? 'admin' : 'viewer';
  const response = http.get(`${API}/api/context`, bearer(tokenOf(data, tenant, loginId), MEASURED));
  if (answered(response, 200, 'context') && response.json('data.tenant') !== tenant) mixedUp.add(1);
}

export function read(data) {
  const tenant = tenantNow();
  const token = tokenOf(data, tenant, 'viewer');
  const list = http.get(`${API}/api/partners?q=LOAD-&page=${turn() % 100}`, bearer(token, { ...MEASURED, name: 'list' }));
  if (!answered(list, 200, 'list')) return;
  const rows = list.json('data');
  belongs(rows.map(({ name }) => name), tenant);
  const row = rows[turn() % rows.length];
  const record = http.get(`${API}/api/partners/${row.id}`, bearer(token, { ...MEASURED, name: 'record' }));
  if (answered(record, 200, 'record')) belongs([record.json('data.name')], tenant);
}

/** A call that creates needs a key of its own (ADR 0023). `crypto.randomUUID` is part of k6. */
const creating = (params) => ({ ...params, headers: { ...params.headers, 'Idempotency-Key': crypto.randomUUID() } });
const newCode = () => `K6-${Date.now().toString(36)}-${__VU}-${__ITER}`.toUpperCase().slice(0, 20);
const newPartner = (tenant) => JSON.stringify({ code: newCode(), name: `Made by a load test (${tenant})`, active: false, version: 0 });

export function create(data) {
  const tenant = tenantNow();
  answered(http.post(`${API}/api/partners`, newPartner(tenant), creating(bearer(tokenOf(data, tenant, 'admin'), MEASURED))), 201, 'create');
}

export function change(data) {
  const tenant = tenantNow();
  const token = tokenOf(data, tenant, 'admin');
  // One record after the other, so two changes of one record are far apart and a 409 is a fault.
  const ids = data.records[tenant];
  const id = ids[Math.floor(turn() / TENANTS.length) % ids.length];
  const before = http.get(`${API}/api/partners/${id}`, bearer(token, { name: 'before change' }));
  if (!answered(before, 200, 'record before change')) return;
  const partner = before.json('data');
  belongs([partner.name], tenant);
  const { code, name, taxId, email, active, version } = partner;
  const body = JSON.stringify({ code, name, taxId, email, active, version, address: `Changed ${Date.now()}` });
  answered(http.put(`${API}/api/partners/${id}`, body, bearer(token, { ...MEASURED, name: 'change' })), 200, 'change');
}

export function ssr(data) {
  const tenant = tenantNow();
  const page = http.get(`${WEB}/u/0/en/partners`, { headers: { Cookie: `cp_access_0=${tokenOf(data, tenant, 'viewer')}` }, tags: MEASURED });
  if (!answered(page, 200, 'page')) return;
  check(page, { 'page holds data': (r) => r.body.includes(`Blue Ocean Garments (cargopilot_${tenant})`) });
  belongs([page.body], tenant);
}

/** Two people save the record they both read. One must win, the other must be told, and the winner's text must be there. */
export function stale(data) {
  const tenant = tenantNow();
  const token = tokenOf(data, tenant, 'admin');
  const made = http.post(`${API}/api/partners`, newPartner(tenant), creating(bearer(token)));
  if (!answered(made, 201, 'create for two')) return;
  const { id, code, version } = made.json('data');
  const save = (name) => ({
    method: 'PUT', url: `${API}/api/partners/${id}`, body: JSON.stringify({ code, name, active: false, version }),
    params: { ...bearer(token, { name: 'save by two' }), responseCallback: http.expectedStatuses(200, 409) },
  });
  const names = ['Saved by Anna', 'Saved by Ben'];
  const answers = http.batch(names.map(save));
  const won = answers.findIndex((r) => r.status === 200);
  const lost = answers.find((r) => r.status !== 200);
  const told = won >= 0 && lost?.status === 409 && lost.json('code') === 'staleVersion';
  check(null, { 'one of two is told staleVersion': () => told });
  const now = http.get(`${API}/api/partners/${id}`, bearer(token, { name: 'after two' })).json('data.name');
  if (!told || now !== names[won]) lostChanges.add(1);
}

/** Only JSON goes to stdout, for run.mjs. */
export const handleSummary = (data) => ({ stdout: JSON.stringify(data.metrics) });
