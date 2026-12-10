// Analytics consent (UK GDPR / PECR). Google Tag Manager is loaded only once the
// visitor has accepted analytics: on "Accept" in the cookie banner, or at startup
// (main.tsx) when they accepted on an earlier visit. Until then, and after
// "Reject", the page never contacts Tag Manager.

const STORAGE_KEY = "lookbyb-cookie-consent";
const GTM_ID = "GTM-PQ5FM2BV";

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
  if (choice === "granted") {
    loadTagManager();
    return;
  }
  if (tagManagerLoaded) gtag("consent", "update", { analytics_storage: "denied" });
  clearAnalyticsCookies();
  // A loaded script can't be unloaded, so withdrawing consent needs a fresh page.
  if (tagManagerLoaded) location.reload();
}

/** Call once at startup: loads analytics if it was accepted on an earlier visit. */
export function startAnalyticsIfAllowed() {
  if (getConsent() === "granted") loadTagManager();
}

let tagManagerLoaded = false;

// Google's tags read the `arguments` object itself; a plain array is ignored.
function gtag(..._args: unknown[]) {
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push(arguments);
}

function loadTagManager() {
  if (tagManagerLoaded) return;
  tagManagerLoaded = true;
  // Consent has to be queued before the script runs. Ads stay denied: the
  // banner only asks about analytics.
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  gtag("js", new Date());
  // Part of Google's standard snippet: fires the container's page view triggers.
  window.dataLayer?.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(script);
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
