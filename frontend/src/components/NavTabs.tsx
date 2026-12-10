// The top nav's tabs, with one underline that slides to the active tab (see
// .appnav__underline in styles.css). Pages with no tab, like the search page,
// show no underline.

import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

export interface NavTab {
  to: string;
  label: string;
  icon: ReactNode;
  /** Paths that highlight this tab. */
  prefixes: string[];
  /** Red count beside the label; hidden at 0. */
  badge?: number;
}

export function NavTabs({ tabs }: { tabs: NavTab[] }) {
  const { pathname } = useLocation();
  const row = useRef<HTMLDivElement>(null);
  const [underline, setUnderline] = useState<{ left: number; width: number } | null>(null);
  const activeTo = tabs.find((t) => t.prefixes.some((p) => pathname.startsWith(p)))?.to;

  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => {
      const tab = el.querySelector<HTMLElement>('[aria-current="page"]');
      setUnderline(tab && { left: tab.offsetLeft, width: tab.offsetWidth });
    };
    measure();
    // Tab widths change when the web font loads or a badge appears.
    const observer = new ResizeObserver(measure);
    for (const tab of el.querySelectorAll("a")) observer.observe(tab);
    return () => observer.disconnect();
  }, [activeTo, tabs.length]);

  return (
    <div className="appnav__tabs" ref={row}>
      {tabs.map(({ to, label, icon, badge = 0 }) => {
        const active = to === activeTo;
        return (
          <Link
            key={to}
            to={to}
            className={`appnav__tab${active ? " appnav__tab--active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {icon}
            {label}
            {badge > 0 && (
              <span className="appnav__badge" aria-label={`${badge} pending`}>
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </Link>
        );
      })}
      {underline && <span className="appnav__underline" style={underline} aria-hidden="true" />}
    </div>
  );
}
