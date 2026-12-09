import { useSyncExternalStore } from "react";

export type Mode = "basic" | "advanced";
const KEY = "vlab:mode";
const listeners = new Set<() => void>();
let mode: Mode = localStorage.getItem(KEY) === "advanced" ? "advanced" : "basic";

export function setMode(m: Mode) {
  mode = m;
  localStorage.setItem(KEY, m);
  listeners.forEach((l) => l());
}

export function useMode(): Mode {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    () => mode,
  );
}
