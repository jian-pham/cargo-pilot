import { showDate } from '../form/date';

/** A time in an answer (ADR 0014). `local` is already on the right clock, so the browser's own zone is never used. */
export type Moment = { epoch: number; local: string; zone: string; offset: string };

/** `23/12/2026 14:05:09`, only where the zone stands beside it, such as in the heading of a column. */
export const showClock = ({ local }: Moment) => `${showDate(local.slice(0, 10))} ${local.slice(11, 19)}`;

/** `23/12/2026 14:05:09 (America/Toronto)` */
export const showMoment = (at: Moment) => `${showClock(at)} (${at.zone})`;
