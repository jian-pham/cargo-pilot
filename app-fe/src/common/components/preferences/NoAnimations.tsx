/**
 * For users who switched animations off. For the whole page, because popups stand beside the frame. What says that something is loading goes on.
 * A rule that is there only for them, and not `html:has(…)` in globals.css: with that one the browser worked out the style of nearly every element anew at each key and scroll.
 */
const RULES = `
*, ::before, ::after { transition: none !important; }
:not(.animate-spin, .animate-pulse, .gn-loading-spinner, .gn-cell-validating, .gn-skeleton, .cp-loading-bar) { animation: none !important; }
`;

export const NoAnimations = () => <style data-animations="off">{RULES}</style>;
