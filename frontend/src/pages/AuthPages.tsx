// The two screens a visitor sees before they're let in:
//   SignInPage:  signed out. A landing page that says what Before You Buy is
//                for (pitch, what you get, an example timeline) beside the
//                "Continue with Google" card (signing in also requests access)
//   PendingPage: signed in but not approved yet (also shown to rejected/revoked
//                 users, who are never told otherwise)

import { Fragment, useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { logout, signInWithGoogle } from "../api/auth";
import { ApiError } from "../api/client";
import { GoogleSignInButton, googleSignOut } from "../components/GoogleSignInButton";
import { HouseAnimation } from "../components/HouseAnimation";
import { Rating } from "../components/PropertyHistory";
import { ME_KEY } from "../hooks/useMe";
import { openCookieSettings } from "../consent";

/** The same lockup as the app nav: the animated house and "lookbyb". */
function BrandMark() {
  return (
    <div className="auth__brand">
      <HouseAnimation width={32} className="house--nav" />
      <span className="appnav__wordmark">lookbyb</span>
    </div>
  );
}

const HEADLINE = ["Know", "a", "home's", "history", "before", "you", "buy."];

/** The headline, word by word: each rises in turn and the last ("buy.") ends
 * blue and underlined (.landing-word in styles.css). */
function AnimatedHeadline() {
  return (
    <>
      {HEADLINE.map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span
            className={`landing-word${i === HEADLINE.length - 1 ? " landing-word--key" : ""}`}
            style={{ "--d": `${0.15 + i * 0.07}s` } as CSSProperties}
          >
            {word}
          </span>
        </Fragment>
      ))}
    </>
  );
}

function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth">
      <div className="auth__card">
        <BrandMark />
        <p className="auth__tagline">
          Know a home's history before you buy.
        </p>
        {children}
      </div>
    </main>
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
    <main className="landing">
      <header className="landing__top">
        <BrandMark />
      </header>

      <section className="landing__intro" aria-labelledby="landing-heading">
        <p className="eyebrow">Property research for England and Wales</p>
        <h1 id="landing-heading" className="landing__headline">
          <AnimatedHeadline />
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

      <section className="landing__features" aria-label="What you get">
        <ul className="landing__list">
          {FEATURES.map((f) => (
            <li key={f.title} className="landing__feature">
              <span className="landing__feature-mark" aria-hidden="true" />
              <div>
                <h3 className="landing__feature-title">{f.title}</h3>
                <p className="landing__feature-text">{f.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ExampleTimeline />

      <footer className="landing__footer">
        Built on open data from HM Land Registry Price Paid, the EPC register and
        Ordnance Survey Open UPRN.{" "}
        <button type="button" className="link-button" onClick={openCookieSettings}>
          Cookie settings
        </button>
      </footer>
    </main>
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

/** A static, made-up example of the property timeline, so a visitor can see
 * what they get before signing in. Not real data, and labelled as such. */
function ExampleTimeline() {
  return (
    <section className="landing__example" aria-labelledby="example-heading">
      <div className="landing__example-head">
        <h2 id="example-heading" className="eyebrow">
          What you'll see
        </h2>
        <span className="landing__example-tag">Example</span>
      </div>
      <p className="landing__example-address">3-bed semi-detached house</p>
      <ol className="landing__timeline">
        <li>
          <span className="landing__when">Mar 2021</span>
          <span className="landing__what">Sold</span>
          <span className="landing__value">£285,000</span>
        </li>
        <li>
          <span className="landing__when">Jan 2021</span>
          <span className="landing__what">EPC certificate</span>
          <span className="landing__value landing__value--rating">
            <Rating band="D" />
            <span aria-label="could reach">→</span>
            <Rating band="B" />
          </span>
        </li>
        <li>
          <span className="landing__when">Jul 2014</span>
          <span className="landing__what">Sold</span>
          <span className="landing__value">£192,500</span>
        </li>
        <li>
          <span className="landing__when">Oct 2003</span>
          <span className="landing__what">Sold</span>
          <span className="landing__value">£121,000</span>
        </li>
      </ol>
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
