// Google's own "Continue with Google" button (Google Identity Services).
//
// Google renders the button and runs the popup; on success it hands us an ID
// token (`credential`), which we post to the gateway. The gateway checks it and
// sets our session cookie, so no redirect URI is needed — only this site's
// origin listed under "Authorised JavaScript origins" in Google Cloud Console.

import { useEffect, useRef, useState } from "react";

const GSI_SRC = "https://accounts.google.com/gsi/client";
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

interface GsiButtonOptions {
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill";
  width?: number;
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
    ux_mode?: "popup";
  }): void;
  renderButton(parent: HTMLElement, options: GsiButtonOptions): void;
  disableAutoSelect(): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
  }
}

let gsiScript: Promise<void> | null = null;

/** Load Google's script once per page. */
function loadGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  gsiScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GSI_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiScript = null; // allow a retry on the next mount
      reject(new Error("Couldn't load Google sign-in"));
    };
    document.head.appendChild(script);
  });
  return gsiScript;
}

/** Stop Google auto-signing the same account back in after sign-out. */
export function googleSignOut() {
  window.google?.accounts?.id?.disableAutoSelect();
}

export function GoogleSignInButton({
  onCredential,
}: {
  onCredential: (credential: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  // The latest handler, so re-renders don't re-initialise Google.
  const handler = useRef(onCredential);
  handler.current = onCredential;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      setError("Sign-in isn't configured (VITE_GOOGLE_CLIENT_ID is not set).");
      return;
    }
    let cancelled = false;
    loadGsi()
      .then(() => {
        const gsi = window.google?.accounts.id;
        if (cancelled || !gsi || !ref.current) return;
        gsi.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (r) => handler.current(r.credential),
          ux_mode: "popup",
        });
        gsi.renderButton(ref.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          width: 280,
        });
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="gsi">
      <div ref={ref} className="gsi__button" />
      {error && (
        <p className="gsi__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
