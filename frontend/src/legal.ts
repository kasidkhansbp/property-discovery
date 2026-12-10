// The facts the legal pages (pages/LegalPages.tsx) quote about who runs the
// site. Fill these in before launch: while a value is null, the pages show a
// highlighted "[to be added]" in its place.

export const OPERATOR: {
  /** Legal name of the person or company that runs lookbyb. */
  name: string | null;
  /** Published contact address for questions, data requests and complaints. */
  email: string | null;
} = {
  name: null,
  email: null,
};

/** Shown on every legal page. Change it whenever their wording changes. */
export const LEGAL_UPDATED = "10 December 2026";

/** The footer links, in order: the first sits on the left of the bar, the rest
 * on the right. Their routes are in App.tsx. */
export const LEGAL_LINKS = [
  { to: "/data-sources", label: "Data sources" },
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
  { to: "/cookies", label: "Cookies" },
] as const;
