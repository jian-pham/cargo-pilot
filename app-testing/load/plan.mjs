// What a run does and what counts as good: the tables of app-document/04-testing/load-round-1.md. Read by k6 and by Node.

/** `rate`: iterations a second at normal load. `p95`: milliseconds that 95% of the measured calls must beat. */
export const FLOWS = {
  signin: { rate: 2, p95: 1000 },
  menu: { rate: 15, p95: 200 },
  read: { rate: 150, p95: 200 },
  create: { rate: 15, p95: 300 },
  change: { rate: 5, p95: 300 },
  ssr: { rate: 15, p95: 800 },
};

/** Measured in a browser while k6 makes the normal load. */
export const BROWSER = { 'browser-list': 2500, 'browser-menu': 200, 'browser-tab': 200 };

/** Each step runs alone, one after the other. `factor` is a multiple of the normal load; smoke has rates of its own. */
export const RUNS = {
  smoke: [{ name: '1x', seconds: 10, rates: { signin: 1, menu: 1, read: 5, create: 1, change: 1, ssr: 1 } }],
  load: [{ name: '1x', seconds: 45, factor: 1 }],
  stress: [1, 2, 3, 4].map((factor) => ({ name: `${factor}x`, seconds: 75, factor })),
  soak: [{ name: '0.5x', seconds: 1800, factor: 0.5 }],
};

export const CHECKS_PASS = 0.99;
export const MAX_DROPPED = 10;

export const rateOf = (step, flow) => step.rates?.[flow] ?? FLOWS[flow].rate * step.factor;
export const scenarioOf = (step, flow) => `${flow}_${step.name.replace('.', '_')}`;
