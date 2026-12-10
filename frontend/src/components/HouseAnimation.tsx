// The home page's house: an inline SVG line drawing animated in CSS (see
// .house in styles.css). The outline draws itself, two eyes
// open (the "look" in lookbyb) and smoke drifts from the chimney. pathLength="1" lets every stroke share one
// dash length, whatever its real size. Decorative only. Used large on the
// home page and small (house--nav) as the brand in the top nav.

export function HouseAnimation({ width = 120, className }: { width?: number; className?: string }) {
  return (
    <svg
      className={className ? `house ${className}` : "house"}
      viewBox="0 0 120 100"
      width={width}
      height={(width * 100) / 120}
      aria-hidden="true"
      focusable="false"
    >
      <g className="house__smoke">
        <circle cx="85" cy="16" r="3" />
        <circle cx="88" cy="16" r="4" />
        <circle cx="84" cy="16" r="3.5" />
      </g>
      <g className="house__lines" fill="none">
        <path className="house__ground" pathLength="1" d="M6 92 H114" />
        <path className="house__walls" pathLength="1" d="M24 92 V52 M96 52 V92" />
        <path className="house__roof" pathLength="1" d="M14 56 L60 18 L106 56" />
        <path className="house__chimney" pathLength="1" d="M80 37 V22 H90 V45" />
      </g>
      <g className="house__eyes">
        <ellipse cx="46" cy="68" rx="8" ry="11" />
        <ellipse cx="74" cy="68" rx="8" ry="11" />
        <circle className="house__glint" cx="49" cy="63" r="3" />
        <circle className="house__glint" cx="77" cy="63" r="3" />
      </g>
    </svg>
  );
}
