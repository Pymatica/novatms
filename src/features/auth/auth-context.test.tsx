import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "./auth-context";

vi.mock("@/lib/api/client", () => ({
  api: {
    login: vi.fn().mockResolvedValue({ id: "u1", email: "operador@novatms.cl", name: "Operador Test", role: "operador" }),
    logout: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock("@/lib/api/http", () => ({
  getStoredUser: vi.fn().mockReturnValue(null),
  setToken: vi.fn(),
  setStoredUser: vi.fn(),
  clearToken: vi.fn(),
}));

function Probe() {
  const { user, login, logout } = useAuth();
  return (
    <div>
      <span>user:{user?.email ?? "none"}</span>
      <button onClick={() => login("operador@novatms.cl", "pass")}>login</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => localStorage.clear());

  it("logs in and logs out", async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByText("user:none")).toBeInTheDocument();
    await act(async () => { screen.getByText("login").click(); });
    expect(screen.getByText("user:operador@novatms.cl")).toBeInTheDocument();
    await act(async () => { screen.getByText("logout").click(); });
    expect(screen.getByText("user:none")).toBeInTheDocument();
  });
});
