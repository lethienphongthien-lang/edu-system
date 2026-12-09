import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "./api";
import { hydrateProgress, type Progress } from "./progress";
import { hydrateLearned } from "./vocab";

export interface User {
  id: number;
  email: string;
  name: string;
}
interface Payload {
  user: User;
  progress: Record<string, Progress>;
  learned: string[];
}
type Status = "loading" | "out" | "in";

interface Ctx {
  status: Status;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetData: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthCtx = createContext<Ctx>(null as unknown as Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);

  const accept = (p: Payload) => {
    hydrateProgress(p.progress);
    hydrateLearned(p.learned);
    setUser(p.user);
    setStatus("in");
  };
  const clear = () => {
    hydrateProgress({});
    hydrateLearned([]);
    setUser(null);
    setStatus("out");
  };

  useEffect(() => {
    api<Payload>("/me").then(accept).catch((e) => (e instanceof ApiError && e.status === 401 ? clear() : clear()));
  }, []);

  const value: Ctx = {
    status,
    user,
    login: async (email, password) => accept(await api<Payload>("/auth/login", "POST", { email, password })),
    register: async (name, email, password) => accept(await api<Payload>("/auth/register", "POST", { name, email, password })),
    logout: async () => {
      await api("/auth/logout", "POST").catch(() => {});
      clear();
    },
    resetData: async () => {
      await api("/me/data", "DELETE");
      hydrateProgress({});
      hydrateLearned([]);
    },
    deleteAccount: async () => {
      await api("/me", "DELETE");
      clear();
    },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
