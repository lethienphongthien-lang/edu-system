import { useSyncExternalStore } from "react";
import { api } from "./api";

const listeners = new Set<() => void>();
let cache: string[] = [];
const emit = () => listeners.forEach((l) => l());

export function hydrateLearned(list: string[]) {
  cache = list;
  emit();
}

export function toggleLearned(term: string) {
  const learned = !cache.includes(term);
  cache = learned ? [...cache, term] : cache.filter((t) => t !== term);
  emit();
  api("/vocab", "PUT", { term, learned }).catch(() => {});
}

export function useLearned(): string[] {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    () => cache,
  );
}

export function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
