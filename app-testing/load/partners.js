// Load on the paths every screen shares: token check, tenant routing, a paged list, one record, a write, and SSR.
import { check, group } from 'k6';
import http from 'k6/http';

const API = __ENV.API_URL || 'http://host.docker.internal:8080';
const WEB = __ENV.WEB_URL || 'http://host.docker.internal:3000';
const PROFILES = {
  smoke: { read: { rate: 5, duration: '10s' }, write: { rate: 1, duration: '10s' }, ssr: { rate: 1, duration: '10s' } },
  load: { read: { rate: 150, duration: '45s' }, write: { rate: 15, duration: '45s' }, ssr: { rate: 15, duration: '45s' } },
};
const profile = PROFILES[__ENV.PROFILE || 'smoke'];
const scenario = (name) => ({ executor: 'constant-arrival-rate', timeUnit: '1s', preAllocatedVUs: 20, maxVUs: 100, exec: name, ...profile[name] });

export const options = {
  scenarios: { read: scenario('read'), write: scenario('write'), ssr: scenario('ssr') },
  thresholds: {
    checks: ['rate>0.99'],
    dropped_iterations: ['count<10'],
    'http_req_duration{scenario:read}': ['p(95)<200'],
    'http_req_duration{scenario:write}': ['p(95)<300'],
    'http_req_duration{scenario:ssr}': ['p(95)<800'],
  },
};

// Sign in once: password hashing is slow on purpose and would hide everything else.
export function setup() {
  return ['acme', 'globex'].map((tenant) => {
    const body = JSON.stringify({ tenant, loginId: 'admin', password: 'cargopilot' });
    const answer = http.post(`${API}/api/auth/login`, body, { headers: { 'Content-Type': 'application/json' } });
    if (answer.status !== 200) throw new Error(`login answered ${answer.status}`);
    return answer.json('data.accessToken');
  });
}

const tokenOf = (tokens) => tokens[__ITER % tokens.length];

export function read(tokens) {
  const params = { headers: { Authorization: `Bearer ${tokenOf(tokens)}` } };
  const list = http.get(`${API}/api/partners?q=seed&page=${__ITER % 6}`, params);
  if (!check(list, { 'list is 200': (r) => r.status === 200 })) return;
  const rows = list.json('data');
  check(http.get(`${API}/api/partners/${rows[__ITER % rows.length].id}`, { ...params, tags: { name: 'partner' } }), { 'record is 200': (r) => r.status === 200 });
}

export function write(tokens) {
  const headers = { Authorization: `Bearer ${tokenOf(tokens)}`, 'Content-Type': 'application/json' };
  const code = `K6-${Date.now().toString(36)}${__VU}${__ITER}`.toUpperCase().slice(0, 20);
  group('create', () => {
    const body = JSON.stringify({ code, name: 'Load test', active: false, version: 0 });
    check(http.post(`${API}/api/partners`, body, { headers }), { 'create is 201': (r) => r.status === 201 });
  });
}

export function ssr(tokens) {
  const page = http.get(`${WEB}/u/0/en/MDM_CMP_PTN`, { headers: { Cookie: `cp_access_0=${tokenOf(tokens)}` } });
  check(page, { 'page holds data': (r) => r.status === 200 && r.body.includes('Blue Ocean Garments') });
}
