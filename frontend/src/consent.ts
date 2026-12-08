// Analytics consent (UK GDPR / PECR). index.html sets every Google Consent
// Mode signal to "denied" before Tag Manager loads, and re-applies a saved
// "granted" choice on later visits. This module records the visitor's choice
// from the cookie banner and tells Google about it.

// Keep in step with the inline script in index.html.
const STORAGE_KEY = "lookbyb-cookie-consent";

export type ConsentChoice = "granted" | "denied";

/** Event that reopens the cookie banner (from a "Cookie settings" link). */
export const OPEN_COOKIE_SETTINGS = "lookbyb:open-cookie-settings";

export function getConsent(): ConsentChoice | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: ConsentChoice) {
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage blocked: the choice still applies for this page view.
  }
  window.gtag?.("consent", "update", { analytics_storage: choice });
  if (choice === "denied") clearAnalyticsCookies();
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));
}

// Withdrawing consent should also remove what was already stored. GA keeps
// its cookies on the site's registrable domain (e.g. .lookbyb.co.uk), so
// expire them on every parent of the current host.
function clearAnalyticsCookies() {
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_") || name === "_gid");
  const parts = location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join(".")}`);
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}
