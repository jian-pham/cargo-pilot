import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faults, flowsOf, middle, parseCsv, percentile, slower, toCsv, totals, COLUMNS } from './result.mjs';

const line = { step: '1x', flow: 'read', rate: 150, p50: 10, p95: 50, p99: 90, failed: 0, dropped: 0, checks: 1 };

test('a target that is missed, dropped calls and failed checks are faults', () => {
  assert.deepEqual(faults(line), []);
  assert.equal(faults({ ...line, p95: 200 }).length, 1);
  assert.equal(faults({ ...line, p95: 200 }, { times: false }).length, 0);
  assert.equal(faults({ ...line, dropped: 10 }).length, 1);
  assert.equal(faults({ ...line, checks: 0.99 }).length, 1);
});

test('a flow without any answer does not pass', () => {
  const [first] = flowsOf('smoke', {});
  assert.equal(first.failed, 100);
  assert.ok(faults(first).length > 0);
  assert.deepEqual(totals({}), ['nothing ran']);
});

test('data of another company is a fault however rare it is', () => {
  assert.equal(totals({ iterations: { values: { count: 9000 } }, mixed_up: { values: { count: 1 } } }).length, 1);
});

test('of three runs the median time counts, and the worst of the failures', () => {
  const runs = [90, 40, 60].map((p95, i) => [{ ...line, p95, failed: i, checks: 1 - i / 10 }]);
  const [mid] = middle(runs);
  assert.equal(mid.p95, 60);
  assert.equal(mid.failed, 2);
  assert.equal(mid.checks, 0.8);
});

test('a line of the history comes back as it was written, and is compared with the last good one of the same machine', () => {
  const row = { date: '2026-12-24', commit: 'abc1234', run: 'load-1x', flow: 'read', rate: 150, p50: 10, p95: 50, p99: 90, 'failed %': 0, dropped: 0, result: 'pass', machine: '32 CPU 15 GB', note: 'app 210%, "db" 90%' };
  const [back] = parseCsv(`${COLUMNS.join(',')}\n${toCsv(row)}\n`);
  assert.equal(back.note, row.note);
  assert.equal(back.p95, '50');
  assert.equal(slower({ ...row, p95: 65 }, [back]), 30);
  assert.equal(slower({ ...row, machine: 'other' }, [back]), null);
  assert.equal(slower(row, [{ ...back, result: 'FAIL' }]), null);
});

test('p95 of twenty is the nineteenth', () => {
  assert.equal(percentile(Array.from({ length: 20 }, (_, i) => i + 1), 0.95), 19);
});
