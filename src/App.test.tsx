import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/lib/theme/theme-provider";
import { AuthProvider } from "@/features/auth/auth-context";
import App from "./App";

function renderApp(initialPath: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <App />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe("App integration", () => {
  beforeEach(() => localStorage.clear());

  it("redirects unauthenticated users to the login screen", async () => {
    renderApp("/");
    await waitFor(() => expect(screen.getByText("Transportation Management")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Ingresar" })).toBeInTheDocument();
  });

  it("renders the dashboard for an authenticated user", async () => {
    localStorage.setItem("novatms_user", JSON.stringify({ id: "u1", name: "Ana Admin", email: "admin@novatms.cl", role: "admin" }));
    localStorage.setItem("novatms_token", "fake-token");
    renderApp("/");
    await waitFor(() => expect(screen.getByText("Dashboard Ejecutivo")).toBeInTheDocument());
  });
});
