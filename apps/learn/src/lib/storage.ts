"use client";
import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const temporary = new Map<string, string>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}

function read(key: string) {
  if (temporary.has(key)) return temporary.get(key) ?? null;
  try { return localStorage.getItem(key); } catch { return null; }
}

function parse<T>(raw: string | null | undefined, initial: T): T {
  if (!raw) return initial;
  try { return JSON.parse(raw) as T; } catch { return initial; }
}

export function useLocal<T>(key: string, initial: T) {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => undefined);
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const value = typeof next === "function" ? (next as (prev: T) => T)(parse(read(key), initial)) : next;
    const serialized = JSON.stringify(value);
    try { localStorage.setItem(key, serialized); temporary.delete(key); }
    catch { temporary.set(key, serialized); }
    listeners.forEach((listener) => listener());
    // Initial value is only used before the first write for a key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [parse(raw, initial), set, raw !== undefined] as const;
}

export type CardState = { ease: number; interval: number; due: number; reps: number };
