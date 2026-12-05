// The two screens a visitor sees before they're let in:
//   SignInPage:  signed out: "Continue with Google" (signing in also requests access)
//   PendingPage: signed in but not approved yet (also shown to rejected/revoked
//                 users, who are never told otherwise)

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { logout, signInWithGoogle } from "../api/auth";
import { ApiError } from "../api/client";
import { GoogleSignInButton, googleSignOut } from "../components/GoogleSignInButton";
import { ME_KEY } from "../hooks/useMe";

function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth">
      <div className="auth__card">
        <div className="auth__brand">
          <span className="brand-tile" aria-hidden="true">
            BYB
          </span>
          <span className="auth__wordmark">Before You Buy</span>
        </div>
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
    <AuthCard>
      <h1 className="auth__title">Sign in</h1>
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
    </AuthCard>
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
