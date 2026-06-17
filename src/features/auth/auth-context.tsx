import { createContext, useContext, useState } from "react";
import { users } from "@/mocks/users";
import type { User } from "@/mocks/types";

interface AuthCtx { user: User | null; login: (email: string) => boolean; logout: () => void; }
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as User) : null;
  });
  const login = (email: string) => {
    const found = users.find((u) => u.email === email.trim().toLowerCase());
    if (!found) return false;
    setUser(found);
    localStorage.setItem("user", JSON.stringify(found));
    return true;
  };
  const logout = () => { setUser(null); localStorage.removeItem("user"); };
  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
