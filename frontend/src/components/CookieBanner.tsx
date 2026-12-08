import { useEffect, useState } from "react";

import { getConsent, OPEN_COOKIE_SETTINGS, setConsent, type ConsentChoice } from "../consent";

// Asks once for analytics consent, and again whenever a "Cookie settings"
// link fires OPEN_COOKIE_SETTINGS. Plain markup (no antd) so it doesn't pull
// the lazy-loaded Ant Design bundle onto the first page.
export function CookieBanner() {
  const [open, setOpen] = useState(() => getConsent() === null);

  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen);
  }, []);

  if (!open) return null;

  const choose = (choice: ConsentChoice) => {
    setConsent(choice);
    setOpen(false);
  };

  return (
    <div className="cookie-banner" role="region" aria-label="Cookie consent">
      <p className="cookie-banner__text">
        We use Google Analytics cookies to understand how the site is used, but only if
        you allow it. Sign-in cookies are always on because the site needs them to work.
      </p>
      <div className="cookie-banner__actions">
        <button type="button" className="cookie-banner__btn" onClick={() => choose("denied")}>
          Reject analytics
        </button>
        <button
          type="button"
          className="cookie-banner__btn cookie-banner__btn--primary"
          onClick={() => choose("granted")}
        >
          Accept analytics
        </button>
      </div>
    </div>
  );
}
