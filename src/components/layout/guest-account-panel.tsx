"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/modal";
import { reportResult } from "@/components/ui/submit";
import { changePasswordAction, logoutAction } from "@/actions/auth";
import { deleteGuestAccountAction } from "@/actions/guest";

export function GuestAccountPanel() {
  const router = useRouter();
  const [cur, setCur] = useState(""), [pw, setPw] = useState(""), [again, setAgain] = useState("");
  const [pending, start] = useTransition();
  const input = "w-full rounded-md border border-border bg-white px-3 py-2 text-sm";
  return (
    <div className="space-y-5">
      <form className="grid gap-2 sm:max-w-sm" onSubmit={(e) => { e.preventDefault(); start(async () => { if (reportResult(await changePasswordAction({ currentPassword: cur, newPassword: pw, confirmPassword: again }))) { setCur(""); setPw(""); setAgain(""); } }); }}>
        <h3 className="text-sm font-semibold">Đổi mật khẩu</h3>
        <input className={input} type="password" autoComplete="current-password" placeholder="Mật khẩu hiện tại" value={cur} onChange={(e) => setCur(e.target.value)} />
        <input className={input} type="password" autoComplete="new-password" placeholder="Mật khẩu mới (8 ký tự, có chữ và số)" value={pw} onChange={(e) => setPw(e.target.value)} />
        <input className={input} type="password" autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" value={again} onChange={(e) => setAgain(e.target.value)} />
        <Button type="submit" variant="secondary" disabled={pending || !cur || !pw || !again}>{pending ? "Đang lưu..." : "Đổi mật khẩu"}</Button>
      </form>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <form action={logoutAction}><Button type="submit" variant="secondary"><LogOut className="size-4" />Đăng xuất</Button></form>
        <ConfirmButton triggerVariant="ghost" triggerClassName="text-danger" triggerLabel="Xóa tài khoản" trigger={<><Trash2 className="size-4" />Xóa tài khoản</>}
          title="Xóa tài khoản khách?" description="Tài khoản, kết quả trò chơi, tiến độ ôn thi và hộp thư tư vấn của bạn sẽ bị xóa. Không thể khôi phục." danger confirmLabel="Xóa vĩnh viễn"
          onConfirm={async () => { if (reportResult(await deleteGuestAccountAction())) { router.push("/"); router.refresh(); } }} />
      </div>
    </div>
  );
}
