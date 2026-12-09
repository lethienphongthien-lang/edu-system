"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, CheckCheck, X } from "lucide-react";
import { approveAllTransfersAction, approveTransferAction, rejectTransferAction } from "@/actions/transfer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { ConfirmButton, Modal } from "@/components/ui/modal";
import { reportResult } from "@/components/ui/submit";
import { useT } from "@/lib/i18n/client";

/** BCH duyệt hoặc từ chối (kèm lý do) một yêu cầu chuyển sinh hoạt. */
export function TransferApprovalActions({ id, name, destination }: { id: string; name: string; destination: string }) {
  const t = useT();
  const router = useRouter();
  const [reject, setReject] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <ConfirmButton triggerVariant="primary" trigger={<><Check className="size-4" /><span className="max-sm:hidden">{t("xfer.appr.approve")}</span></>} triggerLabel={t("xfer.appr.approve")}
        title={t("xfer.appr.approveTitle")} description={t("xfer.appr.approveDesc", { name, dest: destination })} confirmLabel={t("xfer.appr.approve")}
        onConfirm={async () => { reportResult(await approveTransferAction(id)); router.refresh(); }} />
      <Button size="sm" variant="secondary" onClick={() => setReject(true)}><X className="size-4" /><span className="max-sm:hidden">{t("xfer.appr.reject")}</span></Button>
      <Modal open={reject} onClose={() => !busy && setReject(false)} title={t("xfer.appr.rejectTitle")} className="max-w-md">
        <p className="mb-2 text-sm text-muted">{t("xfer.appr.rejectHint")}</p>
        <Textarea className="min-h-20" maxLength={300} placeholder={t("xfer.appr.rejectPh")} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setReject(false)} disabled={busy}>{t("xfer.cancel")}</Button>
          <Button variant="danger" loading={busy} onClick={async () => { setBusy(true); const res = await rejectTransferAction(id, reason); setBusy(false); if (reportResult(res)) { setReject(false); setReason(""); router.refresh(); } }}>{t("xfer.appr.reject")}</Button>
        </div>
      </Modal>
    </div>
  );
}

/** "Duyệt tất cả": duyệt đúng các yêu cầu đang hiển thị trong danh sách (id gửi lên server, không phải mọi yêu cầu hiện có). */
export function ApproveAllTransfers({ ids }: { ids: string[] }) {
  const t = useT();
  const router = useRouter();
  return (
    <ConfirmButton triggerVariant="primary" trigger={<><CheckCheck className="size-4" />{t("xfer.appr.approveAll", { n: ids.length })}</>}
      title={t("xfer.appr.approveAllTitle")} description={t("xfer.appr.approveAllDesc", { n: ids.length })} confirmLabel={t("xfer.appr.approveAll", { n: ids.length })}
      onConfirm={async () => { reportResult(await approveAllTransfersAction(ids)); router.refresh(); }} />
  );
}
