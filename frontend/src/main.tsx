import { DashboardPage } from "./pages/DashboardPage";
import { PipelinePage } from "./pages/PipelinePage";
import { DealsPage } from "./pages/DealsPage";
import { ContactsPage } from "./pages/ContactsPage";
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router-dom";
import { BoardFixture } from "./BoardFixture";
import "./styles.css";
import "./forms.css";
import "./crm.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OrganizationsPage } from "./pages/OrganizationsPage";
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: "always" } },
});

function App() {
  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <aside>
          <Link className="brand" to="/">
            <span className="brand-mark" aria-hidden="true">
              a
            </span>
            accountable
          </Link>
          <nav>
            {[
              "Dashboard",
              "Organizations",
              "Contacts",
              "Deals",
              "Pipeline",
            ].map((name, i) => (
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
            ))}
          </nav>
          <small>Local workspace</small>
        </aside>
        <main>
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
                      The workspace is ready. Record flows and dashboard are
                      under development.
                    </p>
                    <Link to="/feasibility">Open board feasibility check</Link>
                  </section>
                </>
              }
            />
          </Routes>
        </main>
      </BrowserRouter>
    </QueryClientProvider>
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
