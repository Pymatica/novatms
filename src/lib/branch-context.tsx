import { createContext, useContext, useState, type ReactNode } from "react";

const KEY = "novatms_branch";

type BranchCtx = { branch: string; setBranch: (b: string) => void };
const Ctx = createContext<BranchCtx>({ branch: "all", setBranch: () => {} });

export function BranchProvider({ children }: { children: ReactNode }) {
  const [branch, setState] = useState(() => localStorage.getItem(KEY) ?? "all");
  const setBranch = (b: string) => { setState(b); localStorage.setItem(KEY, b); };
  return <Ctx.Provider value={{ branch, setBranch }}>{children}</Ctx.Provider>;
}

// Selected branch shared by the topbar selector and per-module branch filters.
// "all" = todas las sucursales.
export const useBranch = () => useContext(Ctx);
