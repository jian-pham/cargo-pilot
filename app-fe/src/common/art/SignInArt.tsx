const LAND = [
  'M-40 520C60 500 90 540 130 560S200 600 190 660S230 740 290 770S330 850 320 940H-40Z',
  'M680 90C590 100 560 140 520 150S450 190 460 250S430 330 480 370S560 400 570 450S610 500 680 500Z',
  'M250 170C280 150 320 165 315 200S270 245 245 225S225 185 250 170Z',
];
const ROUTES = ['M192 650C300 600 330 340 457 262', 'M290 768C420 740 380 460 476 368', 'M192 650C250 520 170 360 262 226'];
const PLANNED = ['M312 188C350 130 400 60 420 -10', 'M290 768C420 800 560 720 660 700'];
const PORTS = [[192, 650], [290, 768], [457, 262], [476, 368], [262, 226], [312, 188]];

/** The name's mark: two ports and the route between them. */
export function BrandMark() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className="size-7 shrink-0">
      <rect width="24" height="24" rx="5" className="fill-primary" />
      <path d="M7 16.5C7 10 17 14 17 7.5" strokeWidth="2" className="stroke-primary-foreground" />
      <circle cx="7" cy="17" r="2.25" className="fill-primary-foreground" />
      <circle cx="17" cy="7" r="2.25" className="fill-primary-foreground" />
    </svg>
  );
}

/** A sea chart of nowhere in particular: coasts, depth lines, ports and the routes between them. */
export function SignInArt() {
  return (
    <svg aria-hidden viewBox="0 0 640 900" preserveAspectRatio="xMidYMid slice" fill="none" className="absolute inset-0 size-full">
      <path d="M80 0V900M200 0V900M320 0V900M440 0V900M560 0V900M0 90H640M0 210H640M0 330H640M0 450H640M0 570H640M0 690H640M0 810H640"
        className="stroke-primary/10" />
      {[110, 60, 24].map((width) => (
        <g key={width} strokeWidth={width} strokeLinejoin="round" className="stroke-primary/5">{LAND.map((d) => <path key={d} d={d} />)}</g>
      ))}
      <g className="fill-background stroke-primary/30">{LAND.map((d) => <path key={d} d={d} />)}</g>
      <g strokeWidth="1.5" className="stroke-primary">
        {ROUTES.map((d) => <path key={d} d={d} />)}
        <g strokeDasharray="5 6" className="opacity-60">{PLANNED.map((d) => <path key={d} d={d} />)}</g>
        {PORTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" className="fill-background" />)}
      </g>
      <g className="fill-primary">
        {PORTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.5" />)}
        <path d="M0-12C4-7 5-3 5 2V11H-5V2C-5-3-4-7 0-12Z" transform="translate(317 466) rotate(24.5)" />
      </g>
    </svg>
  );
}
