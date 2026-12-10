import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  createBrowserRouter,
  Link,
  Navigate,
  Outlet,
  RouterProvider,
  ScrollRestoration,
  useLocation,
} from "react-router-dom";

import { ApiError } from "./api/client";
import { BrowseCursorsProvider } from "./hooks/useBrowseCursors";
import { CookieBanner } from "./components/CookieBanner";
import { HouseAnimation } from "./components/HouseAnimation";
import { SiteFooter } from "./components/SiteFooter";
import { ME_KEY, useMe } from "./hooks/useMe";
import { ApprovalsPage, Avatar, usePendingApprovals } from "./pages/ApprovalsPage";
import { PendingPage, SignInPage, SignOutButton } from "./pages/AuthPages";
import { CoverageDashboard } from "./pages/CoverageDashboard";
import { QualityDashboard } from "./pages/QualityDashboard";

// One client for the app. Defaults suit a read-only dashboard: don't refetch on
// window focus (the data changes on a pipeline cadence, not per click), and give
// a failed request a single retry (but never an auth failure).
//
// Any 401 means the session has gone (expired, or signed out in another tab),
// and a 403 can mean access was just revoked: re-ask /auth/me, and the gate in
// Layout switches to the sign-in or "being reviewed" screen.
function onAuthError(error: unknown) {
  if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
    void queryClient.invalidateQueries({ queryKey: ME_KEY });
  }
}

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError: onAuthError }),
  mutationCache: new MutationCache({ onError: onAuthError }),
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (count, error) =>
        !(error instanceof ApiError && (error.status === 401 || error.status === 403)) &&
        count < 1,
    },
  },
});

// `prefixes` decides which tab is highlighted. `admin` tabs are hidden from
// everyone else (and the gateway refuses their API calls too). Property search
// has no tab: it is the home page, reached from the brand link.
const VIEWS = [
  { to: "/coverage", label: "UPRN Coverage", prefixes: ["/coverage"], admin: true },
  { to: "/quality", label: "Data Quality", prefixes: ["/quality"], admin: true },
  { to: "/properties", label: "Properties", prefixes: ["/properties"], admin: true },
  { to: "/approvals", label: "Approvals", prefixes: ["/approvals"], admin: true },
];

/**
 * The access gate: nothing below renders until /auth/me says who this is.
 * Signed out -> sign-in page; signed in but not approved -> "being reviewed".
 */
function Layout() {
  const me = useMe();

  if (me.isPending) return <div className="auth-loading" aria-busy="true" />;
  if (me.isError) {
    return (
      <main className="auth">
        <div className="banner banner--error" role="alert">
          <strong>Couldn’t reach Before You Buy.</strong>
          <button type="button" onClick={() => me.refetch()}>
            Retry
          </button>
        </div>
      </main>
    );
  }
  if (!me.data) return <SignInPage />;
  if (me.data.status !== "approved") return <PendingPage email={me.data.email} />;
  return <AppShell />;
}

function AppShell() {
  const { pathname } = useLocation();
  const me = useMe().data!;
  const isAdmin = me.role === "admin";
  const pending = usePendingApprovals(isAdmin);
  // A property screen is a full-screen detail view: on phones it brings its
  // own top bar (with Back) and the app nav steps aside (see styles.css).
  const detail = pathname.startsWith("/property/");

  return (
    <div className={`app${detail ? " app--detail" : ""}`}>
      <nav className="appnav">
        <div className="appnav__inner">
          {/* The brand: the small animated house (HouseAnimation.tsx) and a
              bold lowercase "lookbyb" wordmark, both in brand blue. */}
          <Link to="/" className="appnav__brand" aria-label="lookbyb home">
            <HouseAnimation width={32} className="house--nav" />
            <span className="appnav__wordmark" aria-hidden="true">
              lookbyb
            </span>
          </Link>
          <div className="appnav__tabs">
            {VIEWS.filter((v) => isAdmin || !v.admin).map((v) => {
              const active = v.prefixes.some((p) => pathname.startsWith(p));
              const badge = v.to === "/approvals" ? pending : 0;
              return (
                <Link
                  key={v.to}
                  to={v.to}
                  className={`appnav__tab${active ? " appnav__tab--active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {v.label}
                  {badge > 0 && (
                    <span className="appnav__badge" aria-label={`${badge} pending`}>
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
          <div className="appnav__user">
            <span title={me.email}>
              <Avatar user={me} size={28} />
            </span>
            <SignOutButton className="appnav__signout" />
          </div>
        </div>
      </nav>

      <Outlet />
      <SiteFooter />
      {/* Back restores the list's scroll position; a new screen starts at the top. */}
      <ScrollRestoration />
    </div>
  );
}

/** Admin-only screens: anyone else is sent to the home (search) page. */
function AdminOnly({ children }: { children: ReactNode }) {
  const me = useMe().data;
  return me?.role === "admin" ? <>{children}</> : <Navigate to="/" replace />;
}

/**
 * /properties is the admin-only table. An old /properties?q=... search link
 * goes to the search page instead (for everyone), keeping the query.
 */
function PropertiesGate() {
  const { search } = useLocation();
  if (new URLSearchParams(search).has("q")) {
    return <Navigate to={{ pathname: "/", search }} replace />;
  }
  return (
    <AdminOnly>
      <Outlet />
    </AdminOnly>
  );
}

const router = createBrowserRouter([
  // The legal pages are public: they sit outside Layout, the access gate.
  {
    path: "privacy",
    lazy: () => import("./pages/LegalPages").then((m) => ({ Component: m.PrivacyPage })),
  },
  {
    path: "cookies",
    lazy: () => import("./pages/LegalPages").then((m) => ({ Component: m.CookiesPage })),
  },
  {
    path: "terms",
    lazy: () => import("./pages/LegalPages").then((m) => ({ Component: m.TermsPage })),
  },
  {
    path: "data-sources",
    lazy: () => import("./pages/LegalPages").then((m) => ({ Component: m.DataSourcesPage })),
  },
  {
    element: <Layout />,
    children: [
      // Home is property search, for everyone. Lazy: the Properties screens
      // (and Ant Design with them) load on first visit. The router waits for
      // the chunk before rendering, so there's no flash, and Back still
      // restores scroll (the chunk is cached by then).
      {
        index: true,
        lazy: () => import("./pages/propertiesRoutes").then((m) => ({ Component: m.SearchRoute })),
      },
      { path: "coverage", element: <AdminOnly><CoverageDashboard /></AdminOnly> },
      { path: "quality", element: <AdminOnly><QualityDashboard /></AdminOnly> },
      {
        path: "properties",
        element: <PropertiesGate />,
        children: [
          {
            index: true,
            lazy: () =>
              import("./pages/propertiesRoutes").then((m) => ({ Component: m.PropertiesTableRoute })),
          },
        ],
      },
      { path: "approvals", element: <AdminOnly><ApprovalsPage /></AdminOnly> },
      {
        path: "property/:uprn",
        lazy: () => import("./pages/propertiesRoutes").then((m) => ({ Component: m.PropertyRoute })),
      },
      // Sign-out lands here; once signed in again, it forwards to home.
      { path: "login", element: <Navigate to="/" replace /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowseCursorsProvider>
        <RouterProvider router={router} />
      </BrowseCursorsProvider>
      <CookieBanner />
    </QueryClientProvider>
  );
}
