/** A container ship, for the home screen. */
export function Ship() {
  return (
    <svg viewBox="0 0 220 110" aria-hidden="true" className="w-56 shrink-0">
      <g strokeWidth="1.5" className="fill-info-subtle stroke-info">
        <path d="M58 42h30v16H58zM90 42h30v16H90zM122 42h30v16h-30zM90 24h30v16H90z" />
        <path d="M166 60V28h20v32M171 36h10" />
      </g>
      <path d="M122 24h30v16h-30z" className="fill-primary" />
      <path d="M36 62h162l-12 26H52Z" className="fill-primary" />
      <path d="M8 98q12-6 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0" fill="none" strokeWidth="1.5" strokeLinecap="round" className="
        stroke-input
      " />
    </svg>
  );
}
