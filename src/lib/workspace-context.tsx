import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type Account = {
  id: string;
  name: string;
  account_type: "business" | "personal";
  plan_code: string;
  role?: string;
  deletion_requested_at?: string | null;
};

type Ctx = {
  accounts: Account[];
  currentAccountId: string | null;
  currentAccount: Account | null;
  setCurrentAccountId: (id: string) => void;
};

const WorkspaceContext = createContext<Ctx | null>(null);

const STORAGE_KEY = "spendzen.current_account_id";

export function WorkspaceProvider({ accounts, children }: { accounts: Account[]; children: ReactNode }) {
  const [currentAccountId, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (accounts.length === 0) {
      setCurrent(null);
      return;
    }
    const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    const match = accounts.find((a) => a.id === stored);
    setCurrent(match ? match.id : accounts[0].id);
  }, [accounts]);

  const value = useMemo<Ctx>(
    () => ({
      accounts,
      currentAccountId,
      currentAccount: accounts.find((a) => a.id === currentAccountId) ?? null,
      setCurrentAccountId: (id: string) => {
        localStorage.setItem(STORAGE_KEY, id);
        setCurrent(id);
      },
    }),
    [accounts, currentAccountId],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}