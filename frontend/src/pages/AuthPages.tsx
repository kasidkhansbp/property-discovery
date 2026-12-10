// The two screens a visitor sees before they're let in:
//   SignInPage:  signed out. A landing page that says what lookbyb is for
//                (pitch and an example timeline side by side, then what you
//                get) with the "Continue with Google" card (signing in also requests access)
//   PendingPage: signed in but not approved yet (also shown to rejected/revoked
//                 users, who are never told otherwise)

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { logout, signInWithGoogle } from "../api/auth";
import { ApiError } from "../api/client";
import type { EpcEvent, HistoryEvent, SaleEvent } from "../api/properties";
import { GoogleSignInButton, googleSignOut } from "../components/GoogleSignInButton";
import { HouseAnimation } from "../components/HouseAnimation";
import { HistoryTimeline } from "../components/PropertyHistory";
import { SiteFooter } from "../components/SiteFooter";
import { ME_KEY } from "../hooks/useMe";

/** The same lockup as the app nav: the animated house and "lookbyb". */
function BrandMark() {
  return (
    <div className="auth__brand">
      <HouseAnimation width={32} className="house--nav" />
      <span className="appnav__wordmark">lookbyb</span>
    </div>
  );
}

function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="auth">
        <div className="auth__card">
          <BrandMark />
          <p className="auth__tagline">
            Know a home's history before you buy.
          </p>
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

export function SignInPage() {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCredential(credential: string) {
    setBusy(true);
    setError(null);
    try {
      const me = await signInWithGoogle(credential);
      client.setQueryData(ME_KEY, me);
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 503
          ? "Google sign-in is unavailable right now. Please try again in a moment."
          : "Sign-in didn't work. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <main className="landing">
        <header className="landing__top">
          <BrandMark />
        </header>

        <section className="landing__intro" aria-labelledby="landing-heading">
          <p className="eyebrow">Property research for England and Wales</p>
          <h1 id="landing-heading" className="landing__headline">
            Know a home's history before you buy.
          </h1>
          <p className="landing__lede">
            Look up a home and see every recorded sale and every energy certificate
            on one timeline. Check what it sold for, how often it has changed hands
            and how efficient it is before you make an offer.
          </p>
        </section>

        <section className="landing__card" aria-labelledby="signin-heading">
          <h2 id="signin-heading" className="auth__title">
            Sign in
          </h2>
          <p className="auth__text">
            Invite-only for now. Continue with Google to sign in or request access.
          </p>
          <GoogleSignInButton onCredential={onCredential} />
          {busy && <p className="auth__hint">Signing you in…</p>}
          {error && (
            <p className="auth__error" role="alert">
              {error}
            </p>
          )}
        </section>

        <ExampleTimeline />

        <section className="landing__features" aria-label="What you get">
          <ul className="landing__list">
            {FEATURES.map((f) => (
              <li key={f.title} className="landing__feature">
                <h3 className="landing__feature-title">{f.title}</h3>
                <p className="landing__feature-text">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

const FEATURES = [
  {
    title: "Every recorded sale",
    text: "Price paid, date, freehold or leasehold and new-build flag for each sale, from HM Land Registry.",
  },
  {
    title: "Every energy certificate",
    text: "Current and potential EPC rating, floor area, construction age and tenure for each certificate.",
  },
  {
    title: "One home, one record",
    text: "Sales and certificates are linked to the home's unique property reference number (UPRN), with a map link to its exact location.",
  },
];

function exampleSale(date: string, price: number): SaleEvent {
  return {
    kind: "sale",
    date,
    price,
    transaction_id: `example-${date}`,
    property_type: "S",
    old_new: "N",
    duration: "F",
    saon: null,
    paon: null,
    street: null,
    locality: null,
    town_city: null,
    postcode: null,
    ppd_category: "A",
    match_type: "EXACT",
    match_score: 1,
  };
}

const EXAMPLE_EPC: EpcEvent = {
  kind: "epc",
  date: "2021-01-18",
  certificate_number: "", // made up, so no number is shown
  inspection_date: null,
  current_energy_rating: "D",
  potential_energy_rating: "B",
  current_energy_efficiency: 62,
  potential_energy_efficiency: 84,
  property_type: "House",
  built_form: "Semi-Detached",
  total_floor_area: 88,
  construction_age_band: null,
  tenure: null,
  transaction_type: null,
  co2_emissions_current: null,
  address1: null,
  address2: null,
  address3: null,
  postcode: null,
};

const EXAMPLE_EVENTS: HistoryEvent[] = [
  exampleSale("2021-03-26", 285000),
  EXAMPLE_EPC,
  exampleSale("2014-07-11", 192500),
  exampleSale("2003-10-03", 121000),
];

/** The real property timeline drawn with made-up data, so a visitor can see
 * what they get before signing in. Labelled as an example. */
function ExampleTimeline() {
  return (
    <section className="landing__example" aria-labelledby="example-heading">
      <h2 id="example-heading" className="landing__example-title">
        Example: a 3-bed semi-detached house
      </h2>
      <HistoryTimeline events={EXAMPLE_EVENTS} />
    </section>
  );
}

export function PendingPage({ email }: { email: string }) {
  return (
    <AuthCard>
      <h1 className="auth__title">Your access is being reviewed</h1>
      <p className="auth__text">
        Thanks for signing in. Your request for access is with us, and you'll be
        able to sign in as soon as it's approved.
      </p>
      <p className="auth__hint">
        Signed in as <strong>{email}</strong>
      </p>
      <SignOutButton className="auth__signout" />
    </AuthCard>
  );
}

/** Where sign-out lands. Signed out, every path shows the sign-in page; signed
 * in, /login (like any unknown path) redirects to the user's home tab. */
export const LOGIN_PATH = "/login";

export function SignOutButton({ className }: { className?: string }) {

  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await logout();
    } finally {
      googleSignOut();
      // A full load of /login, not a client-side route change: it drops every
      // cached response and bit of state from this session, and the app starts
      // fresh on the sign-in page.
      window.location.replace(LOGIN_PATH);
    }
  }

  return (
    <button type="button" className={className} onClick={signOut} disabled={busy}>
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
