"use client";
import { useActionState } from "react";
import type { FormState } from "@/actions/auth";

export function ActionForm({ action, submit, children }: { action: (s: FormState, f: FormData) => Promise<FormState>; submit: string; children: React.ReactNode }) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form action={run} className="vx-card">
      {children}
      {state?.error && <p role="alert" style={{ color: "#dc2626", fontWeight: 600 }}>{state.error}</p>}
      <button className="vx-btn" type="submit" disabled={pending}>{pending ? "Đang xử lý…" : submit}</button>
    </form>
  );
}

export function Field({ label, name, type = "text", ...rest }: { label: string; name: string; type?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label style={{ display: "block", marginBottom: ".9rem" }}>
      <span style={{ display: "block", fontWeight: 600, marginBottom: ".25rem" }}>{label}</span>
      <input name={name} type={type} required className="vx-input" {...rest} />
    </label>
  );
}
