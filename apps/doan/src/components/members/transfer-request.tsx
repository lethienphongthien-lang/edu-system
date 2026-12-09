"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRightLeft, CircleCheck, Clock, Info } from "lucide-react";
import { cancelTransferAction, requestTransferAction } from "@/actions/transfer";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { ConfirmButton, Modal } from "@/components/ui/modal";
import { reportResult } from "@/components/ui/submit";
import { useT } from "@/lib/i18n/client";

export type TransferCardState =
  | { kind: "none"; rejected?: { destination: string; reason: string | null } }
  | { kind: "pending"; id: string; destination: string; sentAt: string }
  | { kind: "done"; destination: string | null }
  | { kind: "office" };

/**
 * Mục "Chuyển sinh hoạt Đoàn" ở trang cá nhân của đoàn viên: chỉ bấm nút rồi nhập nơi chuyển đến.
 * Yêu cầu đi vào Hàng chờ duyệt của Ban chấp hành; trong lúc chờ có thể rút lại.
 */
export function TransferRequestCard({ state }: { state: TransferCardState }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dest, setDest] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    const res = await requestTransferAction({ destination: dest });
    setBusy(false);
    if (reportResult(res)) { setOpen(false); setDest(""); router.refresh(); }
  };
  const box = "flex flex-wrap items-center gap-3 rounded-lg border border-border bg-white/85 px-4 py-3";

  if (state.kind === "office") return <p className={`${box} text-sm text-muted`}><Info className="size-4 shrink-0" />{t("xfer.office")}</p>;
  if (state.kind === "done") {
    return (
      <div className={box}>
        <CircleCheck className="size-5 shrink-0 text-success" />
        <div className="min-w-0 flex-1"><div className="font-medium">{t("xfer.doneTitle")}</div>{state.destination && <div className="text-sm text-muted">{t("xfer.doneBody", { dest: state.destination })}</div>}</div>
      </div>
    );
  }
  if (state.kind === "pending") {
    return (
      <div className={box}>
        <Clock className="size-5 shrink-0 text-warning" />
        <div className="min-w-0 flex-1 basis-56"><div className="font-medium">{t("xfer.pendingTitle")}</div><div className="break-words text-sm text-muted">{t("xfer.pendingBody", { dest: state.destination, date: state.sentAt })}</div></div>
        <ConfirmButton triggerVariant="ghost" triggerClassName="text-danger" trigger={t("xfer.withdraw")} title={t("xfer.withdrawTitle")} danger confirmLabel={t("xfer.withdraw")} description={t("xfer.withdrawDesc", { dest: state.destination })}
          onConfirm={async () => { reportResult(await cancelTransferAction(state.id)); router.refresh(); }} />
      </div>
    );
  }
  return (
    <div className={box}>
      <ArrowRightLeft className="size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm text-muted">{t("xfer.intro")}</p>
        {state.rejected && <p className="mt-1 break-words text-sm text-danger">{t("xfer.rejectedTitle")}: {state.rejected.destination}{state.rejected.reason ? ` · ${t("xfer.rejectedReason", { reason: state.rejected.reason })}` : ""}</p>}
      </div>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}><ArrowRightLeft className="size-4" />{t("xfer.button")}</Button>
      <Modal open={open} onClose={() => !busy && setOpen(false)} title={t("xfer.dialogTitle")} className="max-w-md">
        <div className="space-y-3">
          <Field label={t("xfer.destLabel")} required>
            <Input autoFocus value={dest} maxLength={200} placeholder={t("xfer.destPh")} onChange={(e) => setDest(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && dest.trim().length >= 2 && !busy) void submit(); }} />
          </Field>
          <p className="text-xs text-muted">{t("xfer.destHint")}</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>{t("xfer.cancel")}</Button>
            <Button loading={busy} disabled={dest.trim().length < 2} onClick={submit}>{t("xfer.submit")}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
