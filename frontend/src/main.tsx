import { DashboardPage } from "./pages/DashboardPage";
import { PipelinePage } from "./pages/PipelinePage";
import { DealsPage } from "./pages/DealsPage";
import { ContactsPage } from "./pages/ContactsPage";
import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useMatch,
} from "react-router-dom";
import { BoardFixture } from "./BoardFixture";
import "./styles.css";
import "./forms.css";
import "./crm.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OrganizationsPage } from "./pages/OrganizationsPage";
import { useTheme } from "./lib/theme";
import {
  getSessionState,
  initializeSession,
  signOut,
  subscribe,
} from "./auth/session";
import { SignIn } from "./auth/SignIn";
import { WorkspaceSearch } from "./search/WorkspaceSearch";
import { UserMenu } from "./components/UserMenu";
import type { User } from "@supabase/supabase-js";

function App() {
  const { session, loading, error } = useSyncExternalStore(
    subscribe,
    getSessionState,
  );
  const theme = useTheme();
  useEffect(() => {
    void initializeSession();
  }, []);
  if (session)
    return <SignedIn key={session.user.id} user={session.user} theme={theme} />;
  return (
    <div data-theme={theme.effectiveTheme}>
      {loading ? (
        <p role="status">Loading workspace…</p>
      ) : (
        <SignIn unavailable={error} />
      )}
    </div>
  );
}

type WorkspaceProps = { user: User; theme: ReturnType<typeof useTheme> };

function SignedIn(props: WorkspaceProps) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: "always" },
        },
      }),
  );
  useEffect(() => () => client.clear(), [client]);
  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <Workspace {...props} />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

function Workspace({ user, theme }: WorkspaceProps) {
  const fixture = useMatch("/feasibility");

  return (
    <div data-theme={fixture ? "light" : theme.effectiveTheme}>
      <aside>
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">
            a
          </span>
          accountable
        </Link>
        <nav>
          {["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"].map(
            (name, i) => (
              <NavLink
                end={i === 0}
                key={name}
                to={i === 0 ? "/" : `/${name.toLowerCase()}`}
              >
                <span className="nav-icon" aria-hidden="true">
                  {["◫", "▤", "♧", "◇", "▥"][i]}
                </span>
                {name}
              </NavLink>
            ),
          )}
        </nav>
      </aside>
      <main>
        {!fixture && (
          <header className="workspace-topbar">
            <WorkspaceSearch />
            <UserMenu
              user={user}
              theme={theme.theme}
              chooseTheme={theme.chooseTheme}
              signOut={signOut}
            />
          </header>
        )}
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/pipeline" element={<PipelinePage />} />
          <Route path="/deals" element={<DealsPage />} />
          <Route path="/deals/:id" element={<DealsPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/contacts/:id" element={<ContactsPage />} />
          <Route path="/organizations" element={<OrganizationsPage />} />
          <Route path="/organizations/:id" element={<OrganizationsPage />} />
          <Route path="/feasibility" element={<BoardFixture />} />
          <Route
            path="*"
            element={
              <>
                <p className="eyebrow">Your sales workspace</p>
                <h1>Accountable</h1>
                <section>
                  <h2>Application setup</h2>
                  <p>
                    The workspace is ready. Record flows and dashboard are under
                    development.
                  </p>
                  <Link to="/feasibility">Open board feasibility check</Link>
                </section>
              </>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

export function unmount() {
  root.unmount();
}
