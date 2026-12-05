"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reportResult } from "@/components/ui/submit";
import { replyCounselingAction, sendCounselingAction } from "@/actions/guest-counseling";

/** Ô soạn tin: khách gửi thư mới / nhắn thêm, hoặc Admin trả lời (mode="staff"). */
export function CounselingComposer({ mode, threadId, placeholder, submitLabel, goTo }: { mode: "guest" | "staff"; threadId?: string; placeholder: string; submitLabel: string; goTo?: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const send = () => start(async () => {
    const res = mode === "staff" ? await replyCounselingAction(threadId!, text) : await sendCounselingAction({ content: text, threadId });
    if (!reportResult(res)) return;
    setText("");
    const id = (res as { data?: { id?: string } }).data?.id;
    if (goTo && mode === "guest" && id) router.push(`/khach/tu-van/${id}`);
    else router.refresh();
  });
  return (
    <div className="space-y-2">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={2000} placeholder={placeholder} className="w-full rounded-md border border-border bg-white p-3 text-sm" />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted">{text.trim().length}/2000</span>
        <Button disabled={pending || text.trim().length < 10} onClick={() => text.trim().length < 10 ? toast.error("Hãy viết ít nhất 10 ký tự") : send()}><Send className="size-4" />{pending ? "Đang gửi..." : submitLabel}</Button>
      </div>
    </div>
  );
}
