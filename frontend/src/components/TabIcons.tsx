// The top nav's tab icons, drawn like the logo house (blue rounded strokes).
// Each plays one short animation of its own when its tab is hovered or opened
// (see .tabicon in styles.css). Decorative only: the label names the tab.

import type { ReactNode } from "react";

function TabIcon({ children }: { children: ReactNode }) {
  return (
    <svg className="tabicon" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** UPRN Coverage: a map pin drops into place. */
export function PinIcon() {
  return (
    <TabIcon>
      <path className="tabicon__spot" d="M10 28 H22" />
      <g className="tabicon__pin">
        <path className="tabicon__body" d="M16 27 C16 27 24.5 18.5 24.5 12 A8.5 8.5 0 0 0 7.5 12 C7.5 18.5 16 27 16 27 Z" />
        <circle className="tabicon__solid" cx="16" cy="12" r="3" />
      </g>
    </TabIcon>
  );
}

/** Data Quality: the bars of a chart rise in turn. */
export function BarsIcon() {
  return (
    <TabIcon>
      <rect className="tabicon__body tabicon__bar" x="6" y="18" width="5" height="10" />
      <rect className="tabicon__body tabicon__bar" x="13.5" y="12" width="5" height="16" />
      <rect className="tabicon__body tabicon__bar" x="21" y="5" width="5" height="23" />
    </TabIcon>
  );
}

/** Properties: the logo house hops and blinks. */
export function HouseIcon() {
  return (
    <TabIcon>
      <g className="tabicon__house">
        <path className="tabicon__body" d="M7 14 V28 H25 V14" />
        <path d="M4 16 L16 5 L28 16" />
        <g className="tabicon__solid tabicon__eyes">
          <ellipse cx="12.5" cy="20" rx="2" ry="2.8" />
          <ellipse cx="19.5" cy="20" rx="2" ry="2.8" />
        </g>
      </g>
    </TabIcon>
  );
}

/** Approvals: a tick draws itself in a badge. */
export function TickIcon() {
  return (
    <TabIcon>
      <circle className="tabicon__body tabicon__badge" cx="16" cy="16" r="11.5" />
      <path className="tabicon__tick" pathLength="1" d="M10.5 16.5 L14.5 20.5 L22 12" />
    </TabIcon>
  );
}
