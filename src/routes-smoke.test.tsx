import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/lib/theme/theme-provider";
import { AuthProvider } from "@/features/auth/auth-context";
import { BranchProvider } from "@/lib/branch-context";
import App from "./App";

// Leaflet doesn't render in jsdom; stub the map so map-bearing routes can mount.
vi.mock("@/components/shared/map-view", () => ({
  MapView: () => null,
}));

const ROUTES = [
  "/", "/orders", "/orders/new", "/orders/o1", "/trips", "/trips/t1",
  "/planning", "/tendering", "/optimization", "/tracking", "/control-tower",
  "/vehicles", "/vehicles/v1", "/customers", "/customers/new", "/customers/c1",
  "/drivers", "/drivers/dr1", "/invoices", "/invoices/inv1", "/liquidations",
  "/incidents", "/rates", "/rates/r1", "/contracts", "/contracts/ct1",
  "/carriers", "/carriers/car1", "/maintenance", "/fuel", "/tires", "/tolls",
  "/reports", "/settings", "/security", "/audit",
];

function renderApp(path: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <BranchProvider>
            <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>
          </BranchProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe("route smoke test", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("novatms_user", JSON.stringify({ id: "u1", name: "Ana Admin", email: "admin@novatms.cl", role: "admin" }));
    localStorage.setItem("novatms_token", "fake-token");
  });

  it.each(ROUTES)("mounts %s without crashing and renders the shell", async (path) => {
    const { unmount } = renderApp(path);
    // Sidebar present → route resolved to a real page inside the shell, not a blank.
    await waitFor(() => expect(screen.getAllByText("Órdenes").length).toBeGreaterThan(0));
    unmount();
  });

  it("unknown URLs land on a Not Found page, not a blank screen", async () => {
    renderApp("/ruta-inexistente");
    await waitFor(() => expect(screen.getByText("Órdenes")).toBeInTheDocument());
    expect(screen.getByText("Página no encontrada")).toBeInTheDocument();
  });
});
