// Stands in for the backend of system administration until app-be has it: app-document/02-design/system-api.md.
// Usage: node mock/system.mjs [port]. Everything is in memory; POST /reset puts the first data back. Not for production.
import { createServer } from 'node:http';

/** The backend's own texts, from its messages/ files, so that the tests expect the same words from both. */
const TEXTS = {
  badCredentials: ['The sign-in details are wrong, or the login is locked.', 'Thông tin đăng nhập không đúng, hoặc tài khoản đang bị khóa.'],
  badRefreshToken: ['Your session has ended. Please sign in again.', 'Phiên làm việc đã kết thúc. Vui lòng đăng nhập lại.'],
  unauthenticated: ['Please sign in again.', 'Vui lòng đăng nhập lại.'],
  badLink: ['This link was already used or is too old. Ask for a new one.', 'Liên kết này đã được dùng hoặc đã hết hạn. Hãy xin một liên kết mới.'],
  notFound: ['The record does not exist.', 'Bản ghi không tồn tại.'],
  conflict: ['This conflicts with existing data, such as a code already in use.', 'Dữ liệu bị trùng hoặc xung đột với dữ liệu đã có, ví dụ mã đã được dùng.'],
  idempotencyKeyMissing: ['This could not be saved safely. Reload the page and try again.', 'Chưa thể lưu một cách an toàn. Hãy tải lại trang rồi thử lại.'],
  savedBefore: ['An earlier save went through after all, with other content. Discard or close this, and look at what was saved.', 'Lần lưu trước thật ra đã thành công, với nội dung khác. Hãy bỏ hoặc đóng phần này rồi xem lại dữ liệu đã lưu.'],
  staleVersion: ['Someone else changed this record. Reload it and try again.', 'Bản ghi đã được người khác thay đổi. Hãy tải lại rồi thử lại.'],
  validation: ['Some fields are invalid.', 'Một số trường chưa hợp lệ.'],
  connectionFailed: ['The database cannot be used. No database server answers at this address.', 'Không dùng được cơ sở dữ liệu. Không có máy chủ cơ sở dữ liệu nào trả lời ở địa chỉ này.'],
  tenantState: ["This is not possible in the company's current state.", 'Không thể thực hiện khi công ty đang ở trạng thái hiện tại.'],
  customerState: ["This is not possible in the customer's current state.", 'Không thể thực hiện khi khách hàng đang ở trạng thái hiện tại.'],
  subscriptionOverlap: ['The company already has a subscription on one of these days. An open-ended one is only closed by one that starts after it.', 'Công ty đã có gói đăng ký trong một số ngày này. Gói không có ngày kết thúc chỉ được đóng bởi gói bắt đầu sau nó.'],
  lastAdministrator: ['This is the last active administrator. Add or activate another one first.', 'Đây là quản trị viên cuối cùng còn hoạt động. Hãy thêm hoặc kích hoạt một người khác trước.'],
  menuNotEmpty: ['This still holds something. Move or delete that first.', 'Mục này vẫn còn chứa mục khác. Hãy chuyển hoặc xóa chúng trước.'],
  menuNeeded: ['The programs for administration can be neither hidden nor turned off, because nobody could undo it.', 'Không thể ẩn hoặc tắt các màn hình quản trị, vì sẽ không ai hoàn tác được.'],
  programOfProduct: ['This program belongs to the product: it cannot be deleted, and its buttons cannot be changed. You can turn it off or hide it.', 'Màn hình này thuộc sản phẩm: không thể xóa và không thể sửa các nút của nó. Bạn có thể tắt hoặc ẩn nó.'],
  programInPackage: ['A package has this program. Take it out of every package first.', 'Có gói đang chứa màn hình này. Hãy bỏ nó khỏi mọi gói trước.'],
  ownAccount: ['You cannot make your own account inactive.', 'Bạn không thể ngừng tài khoản của chính mình.'],
};
const FIELD_TEXTS = { menuNotEmpty: TEXTS.menuNotEmpty, programOfProduct: TEXTS.programOfProduct, programInPackage: TEXTS.programInPackage, NotBlank: ['Required.', 'Bắt buộc.'], invalid: ['Not valid.', 'Không hợp lệ.'], Pattern: ['Contains a character that is not allowed.', 'Có ký tự không được phép.'], inUse: ['Already in use.', 'Đã được dùng.'], staleVersion: ['Someone else changed this record.', 'Bản ghi đã được người khác thay đổi.'], ownAccount: ['You cannot make your own account inactive.', 'Bạn không thể ngừng tài khoản của chính mình.'], SupportedLanguage: ['This language is not supported.', 'Ngôn ngữ này chưa được hỗ trợ.'] };
/** As the backend is configured. Its call needs no sign-in. */
const LANGUAGES = [{ code: 'en', name: 'English', default: true }, { code: 'vi', name: 'Tiếng Việt', default: false }];
class Refusal extends Error {
  constructor(status, code, fields = []) { super(code); Object.assign(this, { status, code, fields }); }
}
const refuse = (status, code) => { throw new Refusal(status, code); };

let db;
function reset() {
  db = {
    next: 100, sessions: new Map(), answers: new Map(), log: [],
    accounts: [{ id: 1, loginId: 'sysadmin', displayName: 'System Administrator', active: true, version: 0, password: 'cargopilot' }],
    links: new Map([['expired', null]]),
    // What the menu showed before it could say so. Every other program is out of it until somebody shows it.
    settings: new Map(['SHIPMENT', 'FREIGHT', 'INVOICE', 'MDM_CMP_PTN', 'MDM_LOC_LCN'].map((code) => [`PROGRAM:${code}`, { hidden: false, version: 0 }])), off: new Map(), added: [], buttons: new Map(), rules: new Map(),
    roles: [['ACCOUNTANT', 'Accounting', ['partner:read']], ['OPERATOR', 'Operation', ['partner:read']], ['VIEWER', 'Read only', ['partner:read']]].map(([code, name, given]) => ({ code, name, given, version: 0 })),
    customers: [{ id: 1, code: 'DEMO', name: 'Demo Logistics Group', contact: 'owner@demo.example', state: 'ACTIVE', version: 0 },
      ...Array.from({ length: 60 }, (_, i) => ({ id: 10 + i, code: `CUST${String(i + 1).padStart(2, '0')}`, name: `Customer ${i + 1}`, contact: null, state: 'ACTIVE', version: 0 }))],
    packages: [{ id: 1, code: 'BASIC', name: 'Basic', maxUsers: 5, programs: ['MDM_CMP_PTN'], version: 0 }, { id: 2, code: 'PROFESSIONAL', name: 'Professional', maxUsers: 50, programs: ['MDM_CMP_PTN', 'SHIPMENT', 'FREIGHT', 'INVOICE'], version: 0 }],
    tenants: [tenant('acme', 'Acme Forwarding', 'CA', 'CAD', 'America/Toronto', 'PROFESSIONAL'), tenant('globex', 'Globex Forwarding', 'MX', 'MXN', 'America/Mexico_City', 'BASIC')],
  };
  add('REGISTER', 'acme', null, { host: 'postgres', port: 5432, databaseName: 'cargopilot_acme' });
  add('ACTIVATE', 'acme', { state: 'PREPARING' }, { state: 'ACTIVE' });
}
function tenant(code, name, country, currency, timeZone, packageCode) {
  return { code, name, customerCode: 'DEMO', country, currency, timeZone, language: 'en', state: 'ACTIVE', stateReason: null, version: 0,
    connection: { host: 'postgres', port: 5432, databaseName: `cargopilot_${code}`, username: `cargopilot_${code}`, poolSize: 5 },
    subscriptions: [{ id: code === 'acme' ? 1 : 2, packageCode, startsOn: '2026-01-01', endsOn: null }] };
}
/** The menu of the product: kind, code, parent, names, order, fixed, reserved. */
const PRODUCT = [
  ['AREA', 'SAL', null, 'Sales', 'Kinh doanh', 5], ['GROUP', 'SAL_QTN', 'SAL', 'Quotations', 'Báo giá', 10], ['PROGRAM', 'SAL_QTN_OCE', 'SAL_QTN', 'Ocean quotations', 'Báo giá đường biển', 10, false, true],
  ['AREA', 'OCE', null, 'Ocean freight', 'Đường biển', 10], ['GROUP', 'OCE_SHP', 'OCE', 'Shipments', 'Lô hàng', 10],
  ['PROGRAM', 'SHIPMENT', 'OCE_SHP', 'Shipments', 'Lô hàng', 10], ['PROGRAM', 'FREIGHT', 'OCE_SHP', 'Freight', 'Cước', 20], ['PROGRAM', 'INVOICE', 'OCE_SHP', 'Invoices', 'Hóa đơn', 30],
  ['AREA', 'MDM', null, 'Master data', 'Dữ liệu gốc', 20], ['GROUP', 'MDM_CMP', 'MDM', 'Companies', 'Công ty', 10], ['PROGRAM', 'MDM_CMP_PTN', 'MDM_CMP', 'Trade partners', 'Đối tác', 10],
  ['PROGRAM', 'MDM_CMP_CTC', 'MDM_CMP', 'Contacts', 'Người liên hệ', 20, false, true],
  ['GROUP', 'MDM_LOC', 'MDM', 'Places', 'Địa điểm', 20], ['PROGRAM', 'MDM_LOC_LCN', 'MDM_LOC', 'Locations', 'Địa điểm', 10], ['PROGRAM', 'MDM_LOC_CTY', 'MDM_LOC', 'Countries', 'Quốc gia', 20, false, true],
  ['GROUP', 'MDM_FIN', 'MDM', 'Money', 'Tiền tệ', 30], ['PROGRAM', 'MDM_FIN_BNK', 'MDM_FIN', 'Bank accounts', 'Tài khoản ngân hàng', 10, false, true],
  ['AREA', 'ADM', null, 'Administration', 'Quản trị', 30, true], ['GROUP', 'ADM_ORG', 'ADM', 'Organisation', 'Tổ chức', 10, true], ['PROGRAM', 'ADM_ORG_OFC', 'ADM_ORG', 'Offices', 'Văn phòng', 10, true],
  ['PROGRAM', 'ADM_ORG_USR', 'ADM_ORG', 'Users', 'Người dùng', 20, true], ['PROGRAM', 'ADM_ORG_VUS', 'ADM_ORG', 'Visibility users', 'Người dùng tra cứu', 30, false, true], ['PROGRAM', 'ADM_ORG_ROL', 'ADM_ORG', 'Roles', 'Vai trò', 40, true],
].map(([kind, code, parentCode, name, vi, sortOrder, fixed = false, reserved = false]) => ({ kind, code, parentCode, name, names: { vi }, icon: null, sortOrder, hidden: kind === 'PROGRAM' && !fixed, fixed, reserved }));
const FIELDS = ['parentCode', 'name', 'names', 'icon', 'sortOrder', 'hidden'];
/** The product with the programs that were added, each at the end of its group. One with a reserved code takes the place of that entry. */
const base = () => [...PRODUCT.filter((n) => !db.added.some((a) => a.code === n.code)), ...db.added].map((n) => (n.kind === 'PROGRAM' ? { ...n, name: db.off.get(n.code)?.name ?? n.name, alias: db.off.get(n.code)?.alias ?? null } : n));
const productOf = (kind, code) => base().find((n) => n.kind === kind && n.code === code);
function node(kind, code) {
  const found = productOf(kind, code), setting = db.settings.get(`${kind}:${code}`);
  const { reserved, controls, ...product } = found ?? { kind, code, parentCode: null, icon: null, hidden: false, fixed: false };
  const { version = null, ...own } = setting ?? {};
  // The names count one language at a time, the others follow the product.
  return { ...product, ...own, names: { ...product.names, ...own.names }, own: !found, changed: found ? Object.keys(own).filter((field) => kind !== 'PROGRAM' || field !== 'hidden') : [], version };
}
const menu = () => [...base().map((n) => `${n.kind}:${n.code}`), ...[...db.settings.keys()].filter((key) => !productOf(...key.split(':')))].map((key) => node(...key.split(':')));
const URLS = { MDM_CMP_PTN: 'partners', MDM_LOC_LCN: 'locations', ADM_ORG_USR: 'users', ADM_ORG_OFC: 'offices', ADM_ORG_ROL: 'roles' };
/** What the pages declare in page-buttons/*.yml of the backend. */
const ACTIVE = { name: 'active', values: ['true', 'false'] }, text = (name) => ({ name, values: [] }), EVERYWHERE = ['LIST', 'PANEL', 'ROW'];
const PLAIN = { target: '', names: {}, icon: 'none', style: 'NORMAL', group: '', shown: true, conditions: [], otherwise: 'HIDDEN', reason: '', reasons: {} };
const PAGES = {
  ADM_ORG_USR: { places: EVERYWHERE, fields: [text('loginId'), text('email'), ACTIVE], functions: [{ name: 'password-link', places: ['PANEL'] }],
    brings: [{ ...PLAIN, id: 'password-link', function: 'password-link', name: 'New password link', names: { vi: 'Tạo liên kết mật khẩu mới' }, icon: 'key', place: 'PANEL', conditions: [{ field: 'active', comparison: 'IS', values: ['true'] }] }] },
  ADM_ORG_OFC: { places: EVERYWHERE, fields: [text('code'), ACTIVE], functions: [] }, MDM_LOC_LCN: { places: EVERYWHERE, fields: [text('code'), ACTIVE], functions: [] },
  MDM_CMP_PTN: { places: EVERYWHERE, fields: [text('code'), text('taxId'), text('email'), ACTIVE], functions: [] },
};
const pageOf = (p) => ({ places: [], fields: [], functions: [], brings: [], ...PAGES[p.alias ?? p.code] });
const thingOf = (controls) => controls.find((c) => c.code.endsWith(':read'))?.code.split(':')[0];
/** Without the rights of the buttons that the page brings. */
const plainOf = (p) => p.controls.filter((c) => !(PAGES[p.code]?.brings ?? []).some(({ id }) => c.code.endsWith(`:${id}`)));
const settingsOf = (p) => db.buttons.get(p.code) ?? { groups: [], buttons: p.own ? [] : pageOf(p).brings };
/** All that a role can be given. */
const givable = (p) => [...plainOf(p), ...(thingOf(p.controls) ? settingsOf(p).buttons.filter((b) => b.shown).map(({ id, name, names }) => ({ code: `${thingOf(p.controls)}:${id}`, name, names })) : [])];
const buttonsAnswer = (p) => {
  const { places, fields, functions, brings } = pageOf(p), { groups, buttons } = settingsOf(p);
  return { code: p.code, version: p.version, controls: p.controls, places, fields, functions, groups,
    buttons: buttons.map((values) => ({ code: `${thingOf(p.controls)}:${values.id}`, missing: values.function !== 'open-program' && !functions.some((f) => f.name === values.function), values, standard: (p.own ? undefined : brings.find((b) => b.id === values.id)) ?? null })) };
};
/** What the records offer to rules: the `fields()` of a `{Record}Save` of the backend. */
const RECORDS = { MDM_CMP_PTN: [...['code', 'name'].map((name) => ({ name, values: [], fill: false })), ...['taxId', 'address', 'email'].map((name) => ({ name, values: [], fill: true })), { ...ACTIVE, fill: false }] };
/** Every saved version, the latest last. */
const rulesOf = (p) => db.rules.get(p.code) ?? [];
const rulesAnswer = (p) => {
  const fields = RECORDS[p.code] ?? [], latest = rulesOf(p).at(-1);
  return { code: p.code, number: latest?.number ?? 0, setAt: !RECORDS[p.code] && RECORDS[p.alias] ? p.alias : null, fields,
    rules: (latest?.rules ?? []).map((rule) => ({ missing: ![rule.field, ...rule.conditions.map((c) => c.field)].every((name) => fields.some((f) => f.name === name)), rule })) };
};
function setRulesOf(p, { number, rules }) {
  const versions = rulesOf(p);
  if (number !== versions.length) refuse(409, 'staleVersion');
  const wrong = rules.flatMap((r, i) => (r.action === 'FILL' && r.field === 'email' && !r.value.includes('@') ? [{ name: `rules[${i}].value`, code: 'invalid' }] : []));
  if (wrong.length) throw new Refusal(400, 'validation', wrong);
  let last = Math.max(0, ...versions.flatMap((v) => v.rules.map((r) => r.id)));
  const made = rules.map((r) => ({ ...r, id: r.id ?? ++last }));
  if (JSON.stringify(made) !== JSON.stringify(versions.at(-1)?.rules ?? [])) {
    db.rules.set(p.code, [...versions, { number: number + 1, time: moment(), by: actor, rules: made }]);
    add('CHANGE_RULES', null, { code: p.code, rules: String(versions.at(-1)?.rules.length ?? 0) }, { code: p.code, rules: String(made.length) });
  }
  return rulesAnswer(p);
}
function versionsOf(p, id) {
  let before = null;
  return rulesOf(p).flatMap(({ number, time, by, rules }) => {
    const rule = rules.find((r) => r.id === Number(id)) ?? null, same = JSON.stringify(rule) === JSON.stringify(before);
    before = rule;
    return same ? [] : [{ number, time, by, rule }];
  }).reverse();
}
const MEETS = {
  IS: (v, values) => values.includes(v), IS_NOT: (v, values) => !values.includes(v), ONE_OF: (v, values) => values.includes(v), EMPTY: (v) => v === '', NOT_EMPTY: (v) => v !== '',
  CHANGED: (v, _, old) => old !== undefined && old !== v,
};
function tryRule({ rule, before, now }) {
  const met = rule.conditions.every((c) => MEETS[c.comparison](now[c.field] ?? '', c.values, before ? before[c.field] ?? '' : undefined)) && (rule.action !== 'FILL' || !now[rule.field]);
  return { met, value: met ? rule.value : null, message: met ? rule.message : null };
}
/** What the backend refuses besides what the page has checked. */
function setButtonsOf(p, { version, controls, groups, buttons }) {
  fresh(p, { version });
  if (controls && !p.own) refuse(409, 'programOfProduct');
  const wrong = [], plain = (controls ?? p.controls).map((c) => c.code.split(':')[1]), before = programFacts(p);
  buttons.forEach((b, i) => {
    if (plain.includes(b.id)) wrong.push({ name: `buttons[${i}].id`, code: 'inUse' });
    if (!b.name) wrong.push({ name: `buttons[${i}].name`, code: 'NotBlank' });
    if (b.function === 'open-program' && !programs().some((one) => one.code === b.target)) wrong.push({ name: `buttons[${i}].target`, code: 'invalid' });
  });
  if (wrong.length) throw new Refusal(400, 'validation', wrong);
  if (controls) setButtons(p.code, controls);
  const had = givable(p).map((c) => c.code);
  db.buttons.set(p.code, { groups, buttons });
  db.off.set(p.code, { alias: p.alias, url: p.url, name: p.name, active: p.active, version: p.version + 1 });
  const made = programs().find((one) => one.code === p.code), now = [...givable(made).map((c) => c.code), ...buttons.filter((b) => !b.shown).map((b) => `${thingOf(made.controls)}:${b.id}`)];
  for (const role of db.roles) role.given = role.given.filter((code) => !had.includes(code) || now.includes(code));
  add('CHANGE_PROGRAM', null, before, programFacts(made));
  return buttonsAnswer(made);
}
const programs = () => base().filter((n) => n.kind === 'PROGRAM').map(({ code, name, fixed, reserved = false, controls: own }) => {
  if (reserved) return { code, alias: null, name, active: false, fixed: false, own: false, reserved, sold: false, url: null, packages: 0, controls: [], buttons: [], version: null };
  const controls = own ?? [['read', 'Open', 'Mở'], ['write', 'Save', 'Lưu']].map(([what, name, vi]) => ({ code: `${{ MDM_CMP_PTN: 'partner', ADM_ORG_USR: 'user', ADM_ORG_OFC: 'office', ADM_ORG_ROL: 'role', MDM_LOC_LCN: 'location' }[code] ?? code.toLowerCase()}:${what}`, name, names: { vi } }));
  if (!own) for (const { id, name, names } of PAGES[code]?.brings ?? []) controls.push({ code: `${thingOf(controls)}:${id}`, name, names });
  const made = { code, alias: null, name, active: true, fixed, own: !!own, reserved, sold: !fixed, url: URLS[code] ?? null, controls, version: 0, ...db.off.get(code) };
  return { ...made, controls: plainOf(made), buttons: givable(made), packages: db.packages.filter((p) => p.programs.includes(code)).length };
});
const invalid = (name, code = 'invalid') => { throw new Refusal(400, 'validation', [{ name, code }]); };
/** A name in a language that is not supported is refused, unless it is there already. */
const checkNames = (field, names, had = {}) => Object.entries(names ?? {}).forEach(([code, name]) => {
  if (!LANGUAGES.some((l) => l.code === code) && had[code] !== name) invalid(field, 'SupportedLanguage');
});
/** The rules of the buttons of an added program. */
function buttonsOf(program, list = []) {
  const seen = new Set(), others = programs().filter((p) => p.code !== program).flatMap((p) => p.controls.map((c) => c.code));
  const thing = list[0]?.code?.split(':')[0];
  list.forEach((c, i) => {
    const field = `controls[${i}].code`;
    if (!c.name?.trim()) invalid(`controls[${i}].name`, 'NotBlank');
    checkNames(`controls[${i}].names`, c.names);
    if (!/^[a-z][a-z-]*:[a-z][a-z-]*$/.test(c.code ?? '')) invalid(field, c.code ? 'Pattern' : 'NotBlank');
    if (seen.has(c.code) || others.includes(c.code)) invalid(field, 'inUse');
    if (c.code.split(':')[0] !== thing) invalid(field);
    seen.add(c.code);
  });
  if (list.length && !seen.has(`${thing}:read`)) invalid('controls');
  return list.map(({ code, name, names }) => ({ code, name: name.trim(), names: names ?? {} }));
}
const programFacts = ({ code, alias, name, active, url, controls, buttons }) => ({ code, alias, name, active, url, controls: controls.map((c) => `${c.code} (${c.name})`).join(', '),
  buttons: buttons.filter((b) => !controls.some((c) => c.code === b.code)).map((b) => `${b.code} (${b.name})`).join(', ') });
/** Keeps what differs from the product. */
function setMenu(kind, code, body) {
  const key = `${kind}:${code}`, product = productOf(kind, code), { version = null, ...own } = db.settings.get(key) ?? {};
  for (const field of FIELDS) {
    if (body[field] === undefined || body[field] === null) continue;
    const wanted = field === 'names' ? Object.fromEntries(Object.entries(body.names).filter(([l, name]) => product?.names[l] !== name)) : body[field];
    if (product && (field === 'names' ? !Object.keys(wanted).length : product[field] === wanted)) delete own[field]; else own[field] = wanted;
  }
  if (Object.keys(own).length) db.settings.set(key, { ...own, version: version === null ? 0 : version + 1 }); else db.settings.delete(key);
}
const programName = (code, language) => { const { name, names } = node('PROGRAM', code); return language ? names.vi ?? name : name; };
const rightsOf = (role, language) => ({ role: { code: role.code, name: role.name }, version: role.version,
  controls: programs().flatMap((p) => p.buttons.map((c) => ({ code: c.code, name: language ? c.names.vi ?? c.name : c.name, programCode: p.code, programName: programName(p.code, language), given: role.given.includes(c.code), shared: false }))) });
let actor = 'seed';
function moment(now = new Date()) {
  return { epoch: now.getTime(), local: now.toISOString().replace(/\.\d+Z/, '+00:00'), zone: 'UTC', offset: '+00:00' };
}
function add(action, tenantCode, before, after) {
  db.log.unshift({ id: db.next++, at: moment(), by: actor, action, tenantCode, before, after });
}
const day = () => new Date().toISOString().slice(0, 10);
const before = (date) => new Date(Date.parse(date) - 864e5).toISOString().slice(0, 10);
const current = (t) => t.subscriptions.find((s) => s.startsOn <= day() && (!s.endsOn || s.endsOn >= day()));
const packageOf = (code) => db.packages.find((p) => p.code === code);
const showCustomer = (c) => ({ ...c, tenants: db.tenants.filter((t) => t.customerCode === c.code).length });
const showPackage = (p) => ({ ...p, tenants: db.tenants.filter((t) => current(t)?.packageCode === p.code).length });
const showAccount = ({ password, ...a }) => a;
const customerName = (t) => db.customers.find((c) => c.code === t.customerCode).name;
const showTenant = ({ logic, ...t }) => ({ ...t, customerName: customerName(t),
  subscriptions: [...t.subscriptions].sort((a, b) => b.startsOn.localeCompare(a.startsOn)).map((s) => ({ ...s, packageName: packageOf(s.packageCode).name })) });
const showRow = (t) => ({ code: t.code, name: t.name, customerName: customerName(t), country: t.country, packageName: packageOf(current(t)?.packageCode)?.name ?? null, endsOn: current(t)?.endsOn ?? null, state: t.state });

/** The options that the backend has in `BillLogic`, with its texts. */
const LOGIC = [
  ['bill.vat', 'How VAT gets into a bill', 'BY_HAND', { BY_HAND: 'Typed by hand', ONE_LINE: 'Worked out, as one VAT line', PER_RATE: 'Worked out, as one VAT line for each percentage' }],
  ['bill.rate-date', "Which day's exchange rate counts", 'BILL_DATE', { BILL_DATE: 'The day of the bill', DEPARTURE_DATE: 'The day of departure' }],
  ['bill.credit', 'A customer above the credit limit', 'OFF', { OFF: 'Not looked at', WARN: 'Asks before saving', REFUSE: 'Cannot be saved' }],
  ['bill.credit-limit', 'Credit limit of each customer', '0', null],
];
const showLogic = (t) => ({ code: t.code, version: t.version, options: LOGIC.map(([name, label, initial, choices]) => ({ name, label, help: 'Counts for new bills.', programs: ['Trial bills'],
  choices: Object.entries(choices ?? {}).map(([value, label]) => ({ value, label })), min: choices ? null : '0', max: choices ? null : '999999999999', initial, value: (t.logic ?? {})[name] ?? null })) });
const logicText = (logic = {}) => Object.keys(logic).sort().map((name) => `${name}=${logic[name]}`).join(', ');

const find = (list, test) => list.find(test) ?? refuse(404, 'notFound');
const need = (body, ...names) => {
  const missing = names.filter((n) => body[n] === undefined || body[n] === null || String(body[n]).trim() === '');
  if (missing.length) throw new Refusal(400, 'validation', missing.map((name) => ({ name, code: 'NotBlank' })));
};
const unique = (list, key, value) => list.some((x) => x[key] === value) && refuse(409, 'conflict');
const fresh = (record, body) => record.version !== body.version && refuse(409, 'staleVersion');
const connect = (c) => {
  need(c, 'host', 'port', 'databaseName', 'username', 'password', 'poolSize');
  // Any host whose name starts with "bad" cannot be reached.
  return c.host.startsWith('bad') ? refuse(409, 'connectionFailed') : undefined;
};
/** Only what is sold. */
const sellable = (codes = []) => codes.every((code) => programs().some((p) => p.code === code && p.sold)) || invalid('programs');
const strip = ({ password, ...c }) => c;
/** In the order of the backend. The log has its own, the newest first. */
const sorted = (list, key) => [...list].sort((a, b) => (a[key] < b[key] ? -1 : 1));
const page = (list, query, ...keys) => {
  const q = (query.get('q') ?? '').toLowerCase(), size = Number(query.get('size') ?? 50), n = Number(query.get('page') ?? 0);
  const found = list.filter((x) => !q || keys.some((k) => String(x[k] ?? '').toLowerCase().includes(q)));
  return { data: found.slice(n * size, (n + 1) * size), meta: { page: n, size, total: found.length } };
};
const link = (owner) => {
  const token = `t${db.next++}`;
  db.links.set(token, owner);
  return { link: `http://localhost:3001/system/password#${token}`, expiresAt: { epoch: Date.now() + 864e5, local: new Date(Date.now() + 864e5).toISOString().replace(/\.\d+Z/, '+00:00'), zone: 'UTC', offset: '+00:00' } };
};
function session(account) {
  const id = db.next++;
  db.sessions.set(`access-${id}`, account.id).set(`refresh-${id}`, account.id);
  return { accessToken: `access-${id}`, expiresIn: 900, refreshToken: `refresh-${id}`, displayName: account.displayName };
}
const setButtons = (id, list) => {
  const controls = buttonsOf(id, list), gone = programs().find((p) => p.code === id).controls.filter((c) => !controls.some((k) => k.code === c.code)).map((c) => c.code);
  db.added.find((p) => p.code === id).controls = controls;
  for (const role of db.roles) role.given = role.given.filter((code) => !gone.includes(code));
};
const deleteProgram = (id) => {
  const old = programs().find((p) => p.code === id);
  add('DELETE_PROGRAM', null, programFacts(old), null);
  db.added = db.added.filter((p) => p.code !== id);
  db.settings.delete(`PROGRAM:${id}`);
  db.off.delete(id);
  db.buttons.delete(id);
  for (const role of db.roles) role.given = role.given.filter((code) => !old.buttons.some((c) => c.code === code));
};
const endOf = (parentCode) => 10 + Math.max(0, ...menu().filter((n) => n.kind === 'PROGRAM' && n.parentCode === parentCode).map((n) => n.sortOrder));
/** The rules of the code of a program: what is wrong with it, or undefined. */
const wrongForm = (code) => (/^(?!([A-Z]{3}_){0,2}NEW(_|$))[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(_0(0[2-9]|[1-9][0-9]))?$/.test(code) ? undefined : 'Pattern');
const wrongCode = (code) => {
  if (wrongForm(code)) return 'Pattern';
  if (!PRODUCT.some((n) => n.kind === 'GROUP' && n.code === code.slice(0, 7))) return 'invalid';
};
/** Only one that was added, with a code that the product does not know, is renamed. Any other gets an alias. */
const renames = (p, code) => code && code !== shownOf(p) && p.own && !PRODUCT.some((n) => n.code === p.code) && !programs().some((other) => other.code === code && !other.reserved);
const shownOf = ({ code, alias }) => alias ?? code;
const wrongNewCode = (p, code) => (renames(p, code) ? wrongCode(code) : wrongForm(code));
/** Takes over what was sent for one program, with its buttons and its place in the menu when the code is another one. */
function changeProgram(id, { newCode: typed, name, active, url, version }) {
  const old = programs().find((p) => p.code === id), newCode = renames(old, typed) ? typed : id;
  const alias = newCode !== id || typed === undefined ? old.alias : typed === id ? null : typed;
  if (newCode !== id) {
    const parentCode = newCode.slice(0, 7), moves = parentCode !== id.slice(0, 7), sortOrder = moves && endOf(parentCode);
    Object.assign(db.added.find((p) => p.code === id), { code: newCode, parentCode, ...(moves && { sortOrder }) });
    const setting = db.settings.get(`PROGRAM:${id}`);
    db.settings.delete(`PROGRAM:${id}`);
    if (setting) db.settings.set(`PROGRAM:${newCode}`, { ...setting, version: 0 }); else db.settings.delete(`PROGRAM:${newCode}`);
    db.off.delete(id);
    if (db.buttons.has(id)) db.buttons.set(newCode, db.buttons.get(id));
    db.buttons.delete(id);
    for (const { buttons } of db.buttons.values()) for (const b of buttons) if (b.target === id) b.target = newCode;
    for (const pack of db.packages) pack.programs = pack.programs.map((code) => (code === id ? newCode : code));
  }
  db.off.set(newCode, { alias, url: url === undefined ? old.url : url || null, name: name?.trim() ?? old.name, active: active ?? old.active, version: version + 1 });
  const made = programs().find((p) => p.code === newCode);
  add('CHANGE_PROGRAM', null, programFacts(old), programFacts(made));
  return made;
}
function addProgram({ code, newCode, name, url, controls = [] }) {
  const parentCode = code.slice(0, 7), sortOrder = endOf(parentCode);
  db.settings.delete(`PROGRAM:${code}`);
  db.off.delete(code);
  db.added.push({ kind: 'PROGRAM', code, parentCode, name: name.trim(), names: {}, icon: null, sortOrder, hidden: true, fixed: false, controls: buttonsOf(code, controls) });
  if (newCode || url) db.off.set(code, { alias: newCode && newCode !== code ? newCode : null, url: url || null });
  const made = programs().find((p) => p.code === code);
  add('ADD_PROGRAM', null, null, programFacts(made));
  return made;
}
const endSessions = (id) => { for (const [token, owner] of db.sessions) if (owner === id) db.sessions.delete(token); };
function subscribe(t, body) {
  need(body, 'packageCode', 'startsOn');
  packageOf(body.packageCode) ?? refuse(404, 'notFound');
  const open = t.subscriptions.find((s) => !s.endsOn);
  if (open && body.startsOn > open.startsOn) open.endsOn = before(body.startsOn);
  if (t.subscriptions.some((s) => s.startsOn <= (body.endsOn || '9999') && (s.endsOn ?? '9999') >= body.startsOn)) refuse(409, 'subscriptionOverlap');
  t.subscriptions.push({ id: db.next++, packageCode: body.packageCode, startsOn: body.startsOn, endsOn: body.endsOn || null });
}

/** [method, path, handler, is it public]. The answer is [status, data] or a page. */
const ROUTES = [
  ['POST', '/auth/login', ({ body }) => {
    const account = db.accounts.find((a) => a.loginId === body.loginId && a.password === body.password && a.active) ?? refuse(401, 'badCredentials');
    return [200, session(account)];
  }, true],
  ['POST', '/auth/refresh', ({ body }) => {
    const id = db.sessions.get(body.refreshToken) ?? refuse(401, 'badRefreshToken');
    db.sessions.delete(body.refreshToken);
    return [200, session(db.accounts.find((a) => a.id === id))];
  }, true],
  ['POST', '/auth/logout', ({ body }) => { db.sessions.delete(body.refreshToken); return [204]; }, true],
  ['POST', '/auth/password', ({ body }) => {
    const account = db.accounts.find((a) => a.id === db.links.get(body.token)) ?? refuse(401, 'badLink');
    need(body, 'password');
    account.password = body.password;
    db.links.delete(body.token);
    return [204];
  }, true],
  ['GET', '/context', ({ me }) => [200, { loginId: me.loginId, displayName: me.displayName, shortcuts: me.shortcuts ?? {}, animations: me.animations ?? true }]],
  ['PUT', '/shortcuts', ({ body, me }) => { me.shortcuts = body.shortcuts; return [204]; }],
  ['PUT', '/animations', ({ body, me }) => { me.animations = body.animations; return [204]; }],
  ['GET', '/customers', ({ query }) => page(sorted(db.customers, 'code').map(showCustomer), query, 'code', 'name')],
  ['GET', '/customers/:id', ({ id }) => [200, showCustomer(find(db.customers, (c) => c.id === Number(id)))]],
  ['POST', '/customers', ({ body }) => {
    need(body, 'code', 'name');
    unique(db.customers, 'code', body.code);
    const c = { id: db.next++, code: body.code, name: body.name, contact: body.contact ?? null, state: 'ACTIVE', version: 0 };
    db.customers.unshift(c);
    add('CREATE_CUSTOMER', null, null, { code: c.code, name: c.name });
    return [201, showCustomer(c)];
  }],
  ['POST', '/customers/changes', ({ body: { added, changed } }) => {
    const missing = (list, name) => list.flatMap((row, i) => ['code', 'name'].filter((key) => key in row && !String(row[key] ?? '').trim()).map((key) => ({ name: `${name}[${i}].${key}`, code: 'NotBlank' })));
    const twice = added.flatMap((row, i) => (db.customers.some((c) => c.code === row.code) || added.findIndex((one) => one.code === row.code) < i ? [{ name: `added[${i}].code`, code: 'inUse' }] : []));
    const wrong = [...missing(added, 'added'), ...missing(changed, 'changed')];
    if (wrong.length || twice.length) throw new Refusal(400, 'validation', wrong.length ? wrong : twice);
    const known = changed.map((row) => find(db.customers, (c) => c.id === row.id));
    const stale = changed.flatMap((row, i) => (known[i].version === row.version ? [] : [{ name: `changed[${i}].version`, code: 'staleVersion' }]));
    if (stale.length) throw new Refusal(409, 'staleVersion', stale);
    const made = added.map(({ code, name, contact }) => ({ id: db.next++, code, name, contact: contact ?? null, state: 'ACTIVE', version: 0 }));
    db.customers.unshift(...made);
    for (const { code, name } of made) add('CREATE_CUSTOMER', null, null, { code, name });
    changed.forEach(({ name }, i) => add('CHANGE_CUSTOMER', null, { code: known[i].code, name: known[i].name }, { code: known[i].code, name }));
    changed.forEach(({ name, contact }, i) => Object.assign(known[i], { name, contact: contact ?? null, version: known[i].version + 1 }));
    return [200, [...made, ...known].map(showCustomer)];
  }],
  ['PUT', '/customers/:id', ({ id, body }) => {
    const c = find(db.customers, (x) => x.id === Number(id));
    need(body, 'name');
    fresh(c, body);
    add('CHANGE_CUSTOMER', null, { code: c.code, name: c.name }, { code: c.code, name: body.name });
    Object.assign(c, { name: body.name, contact: body.contact ?? null, version: c.version + 1 });
    return [200, showCustomer(c)];
  }],
  ...['suspend', 'activate'].map((action) => ['POST', `/customers/:id/${action}`, ({ id }) => {
    const c = find(db.customers, (x) => x.id === Number(id));
    const state = action === 'suspend' ? 'SUSPENDED' : 'ACTIVE';
    add(`${action.toUpperCase()}_CUSTOMER`, null, { code: c.code, state: c.state }, { code: c.code, state });
    Object.assign(c, { state, version: c.version + 1 });
    if (action === 'suspend') for (const t of db.tenants) if (t.customerCode === c.code && t.state === 'ACTIVE') t.state = 'SUSPENDED';
    return [200, showCustomer(c)];
  }]),
  ['GET', '/programs', () => [200, programs()]],
  ['GET', '/programs/:id/buttons', ({ id }) => [200, buttonsAnswer(find(programs(), (p) => p.code === id && !p.reserved))]],
  ['GET', '/programs/:id/rules', ({ id }) => [200, rulesAnswer(find(programs(), (p) => p.code === id && !p.reserved))]],
  ['PUT', '/programs/:id/rules', ({ id, body }) => [200, setRulesOf(find(programs(), (p) => p.code === id && !p.reserved), body)]],
  ['GET', '/programs/:id/rules/:kind/versions', ({ id, kind }) => [200, versionsOf(find(programs(), (p) => p.code === id), kind)]],
  ['POST', '/programs/:id/rules/try', ({ body }) => [200, tryRule(body)]],
  ['PUT', '/programs/:id/buttons', ({ id, body }) => [200, setButtonsOf(find(programs(), (p) => p.code === id && !p.reserved), body)]],
  ['POST', '/programs', ({ body }) => {
    need(body, 'code', 'name');
    const wrong = wrongCode(body.code);
    if (wrong) invalid('code', wrong);
    unique(programs().filter((p) => !p.reserved).map((p) => ({ code: shownOf(p) })), 'code', body.code);
    return [201, addProgram(body)];
  }],
  ['DELETE', '/programs/:id', ({ id }) => {
    const old = find(programs(), (p) => p.code === id && !p.reserved);
    if (!old.own) refuse(409, 'programOfProduct');
    if (old.packages) refuse(409, 'programInPackage');
    deleteProgram(id);
    return [204];
  }],
  ['POST', '/programs/changes', ({ body: { added = [], changed, deleted = [] } }) => {
    const one = (code) => programs().find((p) => p.code === code && !p.reserved);
    // One that the product only reserves is added by its first change.
    const reserved = (code, version) => version === null && !one(code) && programs().some((p) => p.code === code);
    const wrong = changed.flatMap((row, i) => [
      ...(one(row.code) || reserved(row.code, row.version) ? [] : [['code', 'invalid']]), ...(row.name !== undefined && !row.name?.trim() ? [['name', 'NotBlank']] : []), ...(one(row.code)?.fixed && row.active === false ? [['active', 'menuNeeded']] : []),
      ...(row.newCode && wrongNewCode(one(row.code) ?? { code: row.code }, row.newCode) ? [['newCode', wrongNewCode(one(row.code) ?? { code: row.code }, row.newCode)]] : []),
    ].map(([field, code]) => ({ name: `changed[${i}].${field}`, code })));
    deleted.forEach(({ code }, i) => { const p = one(code); const why = !p ? 'invalid' : !p.own ? 'programOfProduct' : p.packages ? 'programInPackage' : null; if (why) wrong.push({ name: `deleted[${i}].code`, code: why }); });
    // The buttons of each row by the rules of one program, and no code twice in the table.
    const taken = new Set();
    const buttonsIn = (row, code, list) => {
      try {
        const its = buttonsOf(code, list), twice = its.findIndex((c) => taken.has(c.code));
        if (twice >= 0) wrong.push({ name: `${row}.controls[${twice}].code`, code: 'inUse' });
        for (const c of its) taken.add(c.code);
      } catch (refused) {
        if (!(refused instanceof Refusal)) throw refused;
        wrong.push(...refused.fields.map((field) => ({ ...field, name: `${row}.${field.name}` })));
      }
    };
    changed.forEach(({ code, controls }, i) => {
      if (!controls) return;
      if (!one(code) || one(code).own) buttonsIn(`changed[${i}]`, code, controls); else wrong.push({ name: `changed[${i}].controls`, code: 'programOfProduct' });
    });
    added.forEach(({ code, name, controls = [] }, i) => {
      buttonsIn(`added[${i}]`, code, controls);
      const why = wrongCode(code) ?? (one(code) || added.findIndex((other) => other.code === code) < i ? 'inUse' : undefined);
      if (why) wrong.push({ name: `added[${i}].code`, code: why });
      if (!name?.trim()) wrong.push({ name: `added[${i}].name`, code: 'NotBlank' });
    });
    // As they are after the save.
    const urls = new Map(programs().map((p) => [p.code, p.url]));
    for (const { code, url } of changed) if (url !== undefined) urls.set(code, url);
    for (const { code } of deleted) urls.delete(code);
    const all = [...urls.values(), ...added.map(({ url }) => url)];
    for (const [name, rows] of [['changed', changed], ['added', added]]) {
      rows.forEach(({ url }, i) => { if (url && all.filter((other) => other === url).length > 1) wrong.push({ name: `${name}[${i}].url`, code: 'inUse' }); });
    }
    // The codes that are shown, by the same rule. One that is added or renamed may take a reserved one.
    const shown = new Map(programs().map((p) => [p.code, shownOf(p)]));
    for (const { code, newCode } of changed) if (newCode) { shown.set(code, newCode); if (one(code) && renames(one(code), newCode) && !one(newCode)) shown.delete(newCode); }
    for (const { code } of deleted) shown.delete(code);
    for (const { code } of added) if (!one(code)) shown.delete(code);
    const codes = [...shown.values(), ...added.map(({ code }) => code)];
    const unmarked = (name) => !wrong.some((one) => one.name === name);
    changed.forEach(({ newCode }, i) => { if (newCode && codes.filter((code) => code === newCode).length > 1 && unmarked(`changed[${i}].newCode`)) wrong.push({ name: `changed[${i}].newCode`, code: 'inUse' }); });
    added.forEach(({ code }, i) => { if ([...shown.values()].includes(code) && unmarked(`added[${i}].code`)) wrong.push({ name: `added[${i}].code`, code: 'inUse' }); });
    if (wrong.length) throw new Refusal(400, 'validation', wrong);
    const stale = changed.flatMap((row, i) => (!one(row.code) || one(row.code).version === row.version ? [] : [{ name: `changed[${i}].version`, code: 'staleVersion' }]));
    if (stale.length) throw new Refusal(409, 'staleVersion', stale);
    const made = changed.map(({ code, ...row }) => {
      if (!one(code)) {
        addProgram({ code, ...row, name: row.name ?? programs().find((p) => p.code === code).name });
        db.off.set(code, { ...db.off.get(code), active: row.active === true });
        return one(code);
      }
      if (row.controls) setButtons(code, row.controls); return changeProgram(code, row); });
    // The newest stands first in the table.
    const typed = added.toReversed().map(addProgram).toReversed();
    for (const { code } of deleted) deleteProgram(code);
    return [200, [...typed, ...made]];
  }],
  ['PUT', '/programs/:id', ({ id, body }) => {
    const one = () => find(programs(), (p) => p.code === id && !p.reserved);
    fresh(one(), body);
    if (one().fixed && body.active === false) refuse(409, 'menuNeeded');
    if (body.newCode) { const why = wrongNewCode(one(), body.newCode) ?? (programs().some((p) => p.code !== id && !p.reserved && shownOf(p) === body.newCode) ? 'inUse' : undefined); if (why) invalid('newCode', why); }
    if (body.controls) {
      if (!one().own) refuse(409, 'programOfProduct');
      setButtons(id, body.controls);
    }
    return [200, changeProgram(id, body)];
  }],
  ['GET', '/menu', () => [200, menu()]],
  ['POST', '/menu/changes', ({ body: { added, changed, deleted = [] } }) => {
    const old = ({ kind, code }) => menu().find((n) => n.kind === kind && n.code === code);
    const wrong = [
      ...added.flatMap((row, i) => (old(row) ? [{ name: `added[${i}].code`, code: 'inUse' }] : !/^S_[A-Z0-9]{2,20}$/.test(row.code) ? [{ name: `added[${i}].code`, code: 'Pattern' }] : !row.name?.trim() ? [{ name: `added[${i}].name`, code: 'NotBlank' }] : [])),
      ...changed.flatMap((row, i) => (!old(row) ? [{ name: `changed[${i}].code`, code: 'invalid' }] : old(row).fixed && row.hidden ? [{ name: `changed[${i}].hidden`, code: 'menuNeeded' }] : [])),
    ];
    const gone = (one) => deleted.some(({ kind, code }) => kind === one.kind && code === one.code);
    const after = [...menu().map((n) => ({ ...n, ...changed.find((row) => row.kind === n.kind && row.code === n.code) })), ...added].filter((n) => !gone(n));
    deleted.forEach((row, i) => { const why = !old(row)?.own ? 'invalid' : after.some((n) => n.kind === { AREA: 'GROUP', GROUP: 'PROGRAM' }[row.kind] && n.parentCode === row.code) ? 'menuNotEmpty' : null; if (why) wrong.push({ name: `deleted[${i}].code`, code: why }); });
    if (wrong.length) throw new Refusal(400, 'validation', wrong);
    const stale = changed.flatMap((row, i) => (old(row).version === (row.version ?? null) ? [] : [{ name: `changed[${i}].version`, code: 'staleVersion' }]));
    if (stale.length) throw new Refusal(409, 'staleVersion', stale);
    for (const [list, rows] of Object.entries({ added, changed })) rows.forEach((row, i) => checkNames(`${list}[${i}].names`, row.names, old(row)?.names));
    for (const { kind, code, ...row } of [...added, ...changed]) setMenu(kind, code, row);
    for (const { kind, code } of deleted) db.settings.delete(`${kind}:${code}`);
    return [200, [...added, ...changed].map(({ kind, code }) => node(kind, code))];
  }],
  ['PUT', '/menu/:kind/:id', ({ kind, id, body }) => {
    const old = menu().find((n) => n.kind === kind && n.code === id);
    if ((old?.version ?? null) !== body.version) refuse(409, 'staleVersion');
    if (!old) need(body, 'name', 'sortOrder', ...(kind === 'AREA' ? [] : ['parentCode']));
    if (old?.fixed && body.hidden) refuse(409, 'menuNeeded');
    checkNames('names', body.names, old?.names);
    setMenu(kind, id, body);
    return [200, node(kind, id)];
  }],
  ['DELETE', '/menu/:kind/:id', ({ kind, id }) => {
    const old = find(menu(), (n) => n.kind === kind && n.code === id);
    const below = { AREA: 'GROUP', GROUP: 'PROGRAM' }[kind];
    if (old.own && menu().some((n) => n.kind === below && n.parentCode === id)) refuse(409, 'menuNotEmpty');
    // Only the standard says whether a program is shown, so that stays.
    if (kind === 'PROGRAM' && old.hidden === false && !old.fixed) db.settings.set(`${kind}:${id}`, { hidden: false, version: (old.version ?? 0) + 1 }); else db.settings.delete(`${kind}:${id}`);
    return [204];
  }],
  ['GET', '/starting-roles', () => [200, db.roles.map(({ code, name }) => ({ code, name }))]],
  ['GET', '/starting-roles/:id/controls', ({ id, language }) => [200, rightsOf(find(db.roles, (r) => r.code === id), language)]],
  ['PUT', '/starting-roles/:id/controls', ({ id, body, language }) => {
    const role = find(db.roles, (r) => r.code === id);
    fresh(role, body);
    Object.assign(role, { given: body.controls, version: role.version + 1 });
    return [200, rightsOf(role, language)];
  }],
  ['GET', '/packages', ({ query }) => page(sorted(db.packages, 'code').map(showPackage), query, 'code', 'name')],
  ['GET', '/packages/:id', ({ id }) => [200, showPackage(find(db.packages, (p) => p.id === Number(id)))]],
  ['POST', '/packages', ({ body }) => {
    need(body, 'code', 'name', 'maxUsers');
    unique(db.packages, 'code', body.code);
    sellable(body.programs);
    const p = { id: db.next++, code: body.code, name: body.name, maxUsers: body.maxUsers, programs: body.programs ?? [], version: 0 };
    db.packages.unshift(p);
    return [201, showPackage(p)];
  }],
  ['POST', '/packages/changes', ({ body: { added, changed } }) => {
    const sold = (codes) => codes.every((code) => programs().some((p) => p.code === code && p.sold));
    const wrongIn = (list, name) => list.flatMap((row, i) => [
      ...['code', 'name'].filter((key) => key in row && !String(row[key] ?? '').trim()).map((key) => [key, 'NotBlank']), ...(row.maxUsers >= 1 ? [] : [['maxUsers', 'invalid']]), ...(sold(row.programs) ? [] : [['programs', 'invalid']]),
      ...(name === 'added' && (db.packages.some((p) => p.code === row.code) || list.findIndex((one) => one.code === row.code) < i) ? [['code', 'inUse']] : []),
    ].map(([field, code]) => ({ name: `${name}[${i}].${field}`, code })));
    const wrong = [...wrongIn(added, 'added'), ...wrongIn(changed, 'changed')];
    if (wrong.length) throw new Refusal(400, 'validation', wrong);
    const known = changed.map((row) => find(db.packages, (p) => p.id === row.id));
    const stale = changed.flatMap((row, i) => (known[i].version === row.version ? [] : [{ name: `changed[${i}].version`, code: 'staleVersion' }]));
    if (stale.length) throw new Refusal(409, 'staleVersion', stale);
    const made = added.map(({ code, name, maxUsers, programs }) => ({ id: db.next++, code, name, maxUsers, programs, version: 0 }));
    db.packages.unshift(...made);
    changed.forEach(({ name, maxUsers, programs }, i) => {
      const p = known[i];
      add('CHANGE_PACKAGE', null, { code: p.code, programs: p.programs.join(', ') }, { code: p.code, programs: programs.join(', ') });
      Object.assign(p, { name, maxUsers, programs, version: p.version + 1 });
    });
    return [200, [...made, ...known].map(showPackage)];
  }],
  ['PUT', '/packages/:id', ({ id, body }) => {
    const p = find(db.packages, (x) => x.id === Number(id));
    need(body, 'name', 'maxUsers');
    fresh(p, body);
    sellable(body.programs);
    add('CHANGE_PACKAGE', null, { code: p.code, programs: p.programs.join(', ') }, { code: p.code, programs: body.programs.join(', ') });
    Object.assign(p, { name: body.name, maxUsers: body.maxUsers, programs: body.programs, version: p.version + 1 });
    return [200, showPackage(p)];
  }],
  ['POST', '/tenants/connection-test', ({ body }) => { connect(body); return [204]; }],
  ['GET', '/tenants', ({ query }) => page(sorted(db.tenants, 'code').filter((t) => (!query.get('state') || t.state === query.get('state')) && (!query.get('customer') || t.customerCode === query.get('customer'))).map(showRow), query, 'code', 'name', 'customerName')],
  ['GET', '/tenants/:id', ({ id }) => [200, showTenant(find(db.tenants, (t) => t.code === id))]],
  ['POST', '/tenants', ({ body }) => {
    need(body, 'code', 'name', 'customerCode', 'country', 'currency', 'timeZone', 'language', 'packageCode', 'startsOn');
    need(body.connection ?? {}, 'host', 'port', 'databaseName', 'username', 'password', 'poolSize');
    unique(db.tenants, 'code', body.code);
    if (find(db.customers, (c) => c.code === body.customerCode).state !== 'ACTIVE') refuse(409, 'customerState');
    const { packageCode, startsOn, endsOn, connection, code, name, customerCode, country, currency, timeZone, language } = body;
    const t = { code, name, customerCode, country, currency, timeZone, language, state: 'PREPARING', stateReason: null, version: 0, connection: strip(connection), subscriptions: [] };
    subscribe(t, { packageCode, startsOn, endsOn });
    db.tenants.unshift(t);
    add('REGISTER', code, null, t.connection);
    return [201, showTenant(t)];
  }],
  ['PUT', '/tenants/:id', ({ id, body }) => {
    const t = find(db.tenants, (x) => x.code === id);
    need(body, 'name', 'language');
    fresh(t, body);
    Object.assign(t, { name: body.name, language: body.language, version: t.version + 1 });
    return [200, showTenant(t)];
  }],
  ['PUT', '/tenants/:id/connection', ({ id, body }) => {
    const t = find(db.tenants, (x) => x.code === id);
    if (t.state === 'ACTIVE') connect(body); else need(body, 'host', 'port', 'databaseName', 'username', 'password', 'poolSize');
    add('CHANGE_CONNECTION', id, t.connection, strip(body));
    Object.assign(t, { connection: strip(body), version: t.version + 1 });
    return [200, showTenant(t)];
  }],
  ['GET', '/tenants/:id/logic', ({ id }) => [200, showLogic(find(db.tenants, (t) => t.code === id))]],
  ['PUT', '/tenants/:id/logic', ({ id, body }) => {
    const t = find(db.tenants, (x) => x.code === id);
    fresh(t, body);
    const wrong = Object.entries(body.values).filter(([name, value]) => { const option = LOGIC.find((one) => one[0] === name); return !option || (option[3] ? !(value in option[3]) : !/^\d{1,12}$/.test(value)); });
    if (wrong.length) throw new Refusal(400, 'validation', wrong.map(([name]) => ({ name: `values.${name}`, code: 'invalid' })));
    add('CHANGE_LOGIC', id, { logic: logicText(t.logic) }, { logic: logicText(body.values) });
    Object.assign(t, { logic: body.values, version: t.version + 1 });
    return [200, showLogic(t)];
  }],
  ['POST', '/tenants/:id/activate', ({ id }) => {
    const t = find(db.tenants, (x) => x.code === id);
    if (!['PREPARING', 'SUSPENDED'].includes(t.state)) refuse(409, 'tenantState');
    if (db.customers.find((c) => c.code === t.customerCode).state !== 'ACTIVE') refuse(409, 'customerState');
    const failed = t.connection.host.startsWith('bad');
    add(failed ? 'ACTIVATION_FAILED' : 'ACTIVATE', id, { state: t.state }, { state: failed ? t.state : 'ACTIVE' });
    Object.assign(t, failed ? { stateReason: 'No database server answers at this address.' } : { state: 'ACTIVE', stateReason: null }, { version: t.version + 1 });
    return [200, showTenant(t)];
  }],
  ['POST', '/tenants/:id/suspend', ({ id }) => {
    const t = find(db.tenants, (x) => x.code === id);
    if (t.state !== 'ACTIVE') refuse(409, 'tenantState');
    add('SUSPEND', id, { state: 'ACTIVE' }, { state: 'SUSPENDED' });
    Object.assign(t, { state: 'SUSPENDED', version: t.version + 1 });
    return [200, showTenant(t)];
  }],
  ['POST', '/tenants/:id/subscriptions', ({ id, body }) => { const t = find(db.tenants, (x) => x.code === id); subscribe(t, body); return [201, showTenant(t)]; }],
  ['POST', '/tenants/:id/first-administrator', ({ id, body }) => {
    if (find(db.tenants, (x) => x.code === id).state !== 'ACTIVE') refuse(409, 'tenantState');
    need(body, 'loginId', 'displayName', 'email');
    const made = link(null);
    return [201, { ...made, link: made.link.replace('3001/system', '3000').replace('#', `#${id}.`) }];
  }],
  ['GET', '/administrators', ({ query }) => page(sorted(db.accounts, 'loginId').map(showAccount), query, 'loginId', 'displayName')],
  ['GET', '/administrators/:id', ({ id }) => [200, showAccount(find(db.accounts, (x) => x.id === Number(id)))]],
  ['POST', '/administrators', ({ body }) => {
    need(body, 'loginId', 'displayName');
    unique(db.accounts, 'loginId', body.loginId);
    const a = { id: db.next++, loginId: body.loginId, displayName: body.displayName, active: true, version: 0, password: null };
    db.accounts.push(a);
    add('CREATE_ADMINISTRATOR', null, null, { loginId: a.loginId });
    return [201, { administrator: showAccount(a), ...link(a.id) }];
  }],
  ['POST', '/administrators/changes', ({ body: { added, changed }, me }) => {
    const empty = (list, name, ...keys) => list.flatMap((row, i) => keys.filter((key) => !String(row[key] ?? '').trim()).map((key) => ({ name: `${name}[${i}].${key}`, code: 'NotBlank' })));
    const missing = [...empty(added, 'added', 'loginId', 'displayName'), ...empty(changed, 'changed', 'displayName')];
    if (missing.length) throw new Refusal(400, 'validation', missing);
    const known = changed.map((row) => find(db.accounts, (a) => a.id === row.id));
    const wrong = [
      ...added.flatMap((row, i) => (db.accounts.some((a) => a.loginId === row.loginId) || added.findIndex((one) => one.loginId === row.loginId) < i ? [{ name: `added[${i}].loginId`, code: 'inUse' }] : [])),
      ...changed.flatMap((row, i) => (known[i].version === row.version && !row.active && row.id === me.id ? [{ name: `changed[${i}].active`, code: 'ownAccount' }] : [])),
    ];
    if (wrong.length) throw new Refusal(400, 'validation', wrong);
    const stale = changed.flatMap((row, i) => (known[i].version === row.version ? [] : [{ name: `changed[${i}].version`, code: 'staleVersion' }]));
    if (stale.length) throw new Refusal(409, 'staleVersion', stale);
    const made = added.map(({ loginId, displayName }) => ({ id: db.next++, loginId, displayName, active: true, version: 0, password: null }));
    db.accounts.push(...made);
    for (const { loginId } of made) add('CREATE_ADMINISTRATOR', null, null, { loginId });
    changed.forEach(({ displayName, active }, i) => {
      Object.assign(known[i], { displayName, active, version: known[i].version + 1 });
      if (!active) endSessions(known[i].id);
    });
    return [200, { added: made.map((a) => ({ administrator: showAccount(a), ...link(a.id) })), changed: known.map(showAccount) }];
  }],
  ['PUT', '/administrators/:id', ({ id, body, me }) => {
    const a = find(db.accounts, (x) => x.id === Number(id));
    need(body, 'displayName');
    fresh(a, body);
    if (!body.active && a.id === me.id) refuse(409, 'ownAccount');
    Object.assign(a, { displayName: body.displayName, active: body.active, version: a.version + 1 });
    if (!a.active) endSessions(a.id);
    return [200, showAccount(a)];
  }],
  ['POST', '/administrators/:id/password-link', ({ id }) => {
    const a = find(db.accounts, (x) => x.id === Number(id));
    endSessions(a.id);
    return [201, link(a.id)];
  }],
  ['GET', '/log', ({ query }) => page(db.log.filter((l) => !query.get('tenant') || l.tenantCode === query.get('tenant')), query, 'action', 'by')],
].map(([method, path, handler, open]) => ({ method, handler, open, path: new RegExp(`^/api/system${path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`) }));

reset();
createServer(async (request, response) => {
  const url = new URL(request.url, 'http://mock');
  const language = request.headers['accept-language']?.startsWith('vi') ? 1 : 0;
  const send = (status, value) => {
    response.writeHead(status, { 'content-type': 'application/json', 'x-trace-id': 'mock' });
    response.end(status === 204 ? undefined : JSON.stringify(value));
  };
  try {
    if (url.pathname === '/api/languages') return send(200, { data: LANGUAGES, meta: null });
    if (url.pathname === '/reset') { reset(); return send(204); }
    let text = '';
    for await (const chunk of request) text += chunk;
    const route = ROUTES.find((r) => r.method === request.method && r.path.test(url.pathname)) ?? refuse(404, 'notFound');
    const me = db.accounts.find((a) => a.id === db.sessions.get(request.headers.authorization?.slice('Bearer '.length)));
    if (!route.open && !me?.active) refuse(401, 'unauthenticated');
    actor = me?.loginId ?? 'anonymous';
    // Saving twice makes one record (ADR 0023): the calls of the backend that have @Once.
    const once = request.method === 'POST' && /^\/api\/system\/(administrators|customers|packages|programs|tenants|\w+\/changes|tenants\/[^/]+\/subscriptions)$/.test(url.pathname);
    const key = once && `${me.loginId} ${url.pathname} ${request.headers['idempotency-key'] ?? refuse(400, 'idempotencyKeyMissing')}`;
    const before = once && db.answers.get(key);
    if (before) return before.text === text ? send(...before.answer) : refuse(409, 'savedBefore');
    const { id, kind } = route.path.exec(url.pathname).groups ?? {};
    const answer = route.handler({ language, kind, id: id && decodeURIComponent(id), query: url.searchParams, body: text ? JSON.parse(text) : {}, me });
    if (once) db.answers.set(key, { text, answer: [answer[0], { data: answer[1], meta: null }] });
    return Array.isArray(answer) ? send(answer[0], { data: answer[1], meta: null }) : send(200, answer);
  } catch (error) {
    if (!(error instanceof Refusal)) { console.error(error); return send(500, { status: 500, code: 'internal', message: 'Internal error', detail: '', fields: [] }); }
    const message = TEXTS[error.code][language];
    return send(error.status, { status: error.status, code: error.code, message, detail: error.code, fields: error.fields.map((f) => ({ ...f, message: FIELD_TEXTS[f.code][language] })) });
  }
}).listen(Number(process.argv[2] ?? 8099), () => console.log('mock of the system calls is ready'));
