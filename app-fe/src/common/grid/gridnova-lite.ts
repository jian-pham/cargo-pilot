/**
 * What `gridnova-react` gets when it imports `gridnova` (the alias in next.config.ts). It asks for the full grid, with
 * Excel, PDF, pivot and charts; this is the grid without them. A screen that needs one adds its module here.
 */
export * from 'gridnova/lite';

/** `gridnova-react` imports it by name for its chart component, which is not used here. */
export function createChart(): never {
  throw new Error('Charts are not included: export createChart from gridnova/modules/charts in gridnova-lite.ts');
}
