import { Link } from "react-router-dom";

import { openCookieSettings } from "../consent";
import { LEGAL_LINKS } from "../legal";

// The footer on every screen, signed in or not, laid out like Google's: a
// full-width grey bar of short links at the bottom of the window. "Cookie
// settings" is here because consent must be as easy to withdraw as it was to
// give.
//
// index.html has a static copy for the landing page: keep the two in step.
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav className="site-footer__links" aria-label="Legal">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.to} to={l.to}>
            {l.label}
          </Link>
        ))}
        <button type="button" onClick={openCookieSettings}>
          Cookie settings
        </button>
      </nav>
    </footer>
  );
}
