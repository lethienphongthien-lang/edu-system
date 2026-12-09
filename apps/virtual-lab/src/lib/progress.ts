import { useSyncExternalStore } from "react";
import { api } from "./api";

export interface Progress {
  done: boolean;
  score: number;
  total: number;
}
type Store = Record<string, Progress>;

const listeners = new Set<() => void>();
let cache: Store = {};
const emit = () => listeners.forEach((l) => l());

/** Nạp tiến độ từ máy chủ sau khi đăng nhập (hoặc xóa khi đăng xuất). */
export function hydrateProgress(s: Store) {
  cache = s;
  emit();
}

export function markDone(id: string, score: number, total: number) {
  api("/quiz", "POST", { experimentId: id, score, total }).catch(() => {}); // luôn ghi vào lịch sử
  const prev = cache[id];
  if (prev && prev.score >= score) return;
  cache = { ...cache, [id]: { done: true, score, total } };
  emit();
}

export function useProgress(): Store {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    () => cache,
  );
}
