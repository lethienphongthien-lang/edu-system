"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { createChallengeAction, reviewChallengeAction, submitChallengeAction } from "@/actions/challenge";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action";
import { CHALLENGE_PATH, CHALLENGE_QUESTION_EXAMPLES } from "@/lib/challenge";

function ActionForm<T>({ send, children, label, next }: {
  send: (form: FormData) => Promise<ActionResult<T>>;
  children: ReactNode;
  label: string;
  next?: (data: T) => string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; error: boolean } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setResult(null);
    try {
      const res = await send(new FormData(form));
      if (!res.ok) {
        setResult({ text: res.error, error: true });
        return;
      }
      form.reset();
      setResult({ text: res.message ?? "Đã lưu.", error: false });
      if (next && res.data) router.push(next(res.data));
      router.refresh();
    } catch {
      setResult({ text: "Chưa gửi được. Vui lòng thử lại.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3" aria-busy={busy}>
      <fieldset className="space-y-3" disabled={busy}>{children}</fieldset>
      <Button type="submit" size="sm" loading={busy}>{label}</Button>
      {result && <p role={result.error ? "alert" : "status"} className={result.error ? "text-sm text-danger" : "text-sm text-primary"}>{result.text}</p>}
    </form>
  );
}

const inputClass = "mt-1 block w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-slate-900";

export function CreateChallengeForm({ today }: { today: string }) {
  return (
    <ActionForm send={createChallengeAction} label="Đăng thử thách" next={(data) => `${CHALLENGE_PATH}/${data.id}`}>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="block text-sm font-medium">Tên thử thách
          <input className={inputClass} name="title" required minLength={3} maxLength={100} placeholder="Ví dụ: 7 ngày làm việc tốt" />
        </label>
        <label className="block text-sm font-medium">Ngày bắt đầu
          <input className={inputClass} type="date" name="startsOn" required min={today} defaultValue={today} />
        </label>
      </div>
      {CHALLENGE_QUESTION_EXAMPLES.map((example, index) => (
        <label key={example} className="block text-sm font-medium">Câu đố ngày {index + 1}
          <textarea className={inputClass} name="question" required minLength={5} maxLength={300} rows={2} placeholder={example} />
        </label>
      ))}
    </ActionForm>
  );
}

export function SubmitChallengeForm({ challengeId, day }: { challengeId: string; day: number }) {
  return (
    <ActionForm send={(form) => submitChallengeAction(challengeId, day, form)} label="Gửi câu trả lời">
      <label className="block text-sm font-medium">Câu trả lời của bạn
        <textarea className={inputClass} name="answer" rows={2} maxLength={500} required />
      </label>
    </ActionForm>
  );
}

export function ChallengeFeedbackForm({ challengeId, submissionId }: { challengeId: string; submissionId: string }) {
  return (
    <ActionForm send={(form) => reviewChallengeAction(challengeId, submissionId, form)} label="Gửi phản hồi">
      <label className="block text-sm font-medium">Lời phản hồi
        <textarea className={inputClass} name="feedback" rows={2} maxLength={300} required />
      </label>
    </ActionForm>
  );
}
