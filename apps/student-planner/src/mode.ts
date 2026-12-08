import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type PlannerMode = 'student' | 'teacher';

export const useMode = create<{ mode: PlannerMode | null; setMode: (mode: PlannerMode) => void }>()(
  persist((set) => ({ mode: null, setMode: (mode) => set({ mode }) }), {
    name: 'student-planner-mode',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ mode }) => ({ mode }),
  }),
);

type Hydration = { hasHydrated: () => boolean; onFinishHydration: (listener: () => void) => () => void };

export function useHydrated(storage: Hydration) {
  return useSyncExternalStore(storage.onFinishHydration, storage.hasHydrated, storage.hasHydrated);
}
