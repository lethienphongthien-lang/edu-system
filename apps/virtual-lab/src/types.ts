import type { ComponentType } from "react";
import type { ExpContent } from "./content/types";
import { b, type B } from "./lib/lang";

export type Subject = "ly" | "hoa" | "sinh";

export const SUBJECTS: Record<Subject, { name: B; from: string; to: string }> = {
  ly: { name: b("Vật lý", "Physics"), from: "#3b82f6", to: "#6366f1" },
  hoa: { name: b("Hóa học", "Chemistry"), from: "#ec4899", to: "#f97316" },
  sinh: { name: b("Sinh học", "Biology"), from: "#10b981", to: "#14b8a6" },
};
export const SUBJECT_KEYS = Object.keys(SUBJECTS) as Subject[];

export type Experiment = ExpContent & { Component: ComponentType };
