import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "./auth-context";

function Probe() {
  const { user, login, logout } = useAuth();
  return (
    <div>
      <span>user:{user?.email ?? "none"}</span>
      <button onClick={() => login("operador@tms.local")}>login</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => localStorage.clear());
  it("logs in a known user and logs out", async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByText("user:none")).toBeInTheDocument();
    await act(async () => { screen.getByText("login").click(); });
    expect(screen.getByText("user:operador@tms.local")).toBeInTheDocument();
    await act(async () => { screen.getByText("logout").click(); });
    expect(screen.getByText("user:none")).toBeInTheDocument();
  });
});
