"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, Send, Ban, Trash2, Check, RefreshCw, ExternalLink, Eye, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { StatusBadge, type Tone } from "@/components/ui/misc";
import { reportResult } from "@/components/ui/submit";
import { weeklyDigestNowAction, approveFacebookAction, importFacebookNowAction, cancelScheduledAction, deleteScheduledAction, publishScheduledNowAction, setScheduledDateAction, setScheduledKindAction, importUploadedAction } from "@/actions/scheduled-posts";

type Item = { id: string; status: "REVIEW" | "PENDING" | "PUBLISHED" | "FAILED" | "CANCELLED"; kind: string; title: string; sourceName: string; error: string | null; aiDrafted: boolean; aiNote: string | null; summary: string | null; coverUrl: string | null; preview: React.ReactNode; sourceUrl: string | null; articleId: string | null; date: string };

const KINDS: [string, string][] = [["ANNOUNCEMENT", "Thông báo"], ["PLAN", "Kế hoạch"], ["NEWS", "Tin tức"], ["STORY", "Câu chuyện đẹp"], ["CAREER", "Hướng nghiệp"], ["DOCUMENT", "Tài liệu sinh hoạt"]];
const KIND_LABEL = Object.fromEntries(KINDS);
const STATUS: Record<Item["status"], [string, Tone]> = { REVIEW: ["Chờ duyệt", "blue"], PENDING: ["Chờ đăng", "amber"], PUBLISHED: ["Đã đăng", "green"], FAILED: ["Lỗi", "red"], CANCELLED: ["Đã hủy", "gray"] };
const vn = (d: string) => d.split("-").reverse().join("/");

export function ScheduledManager({ items, today, fbEnabled, aiEnabled }: { items: Item[]; today: string; fbEnabled: boolean; aiEnabled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<string[]>([]);
  const [progress, setProgress] = useState("");
  const [view, setView] = useState<Item | null>(null);
  const pick = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [tab, setTab] = useState(KINDS[0][0]);
  const tabLabel = KIND_LABEL[tab];
  const group = items.filter((i) => i.kind === tab);
  // Chọn hoặc thả tệp là tự tải lên và đưa vào hàng đợi, không cần bấm thêm nút nào
  const uploadNow = (list: FileList | null) => {
    if (!list || !list.length) return;
    const all = [...list].filter((f) => /\.(docx|txt|md)$/i.test(f.name));
    if (all.length < list.length) toast.error("Đã bỏ qua tệp không phải .docx, .txt, .md");
    const files = all.filter((f) => f.size <= 10 * 1024 * 1024).slice(0, 30);
    if (files.length < all.length) toast.error("Đã bỏ qua tệp lớn hơn 10MB hoặc quá 30 tệp");
    if (!files.length) return;
    start(async () => {
      const errs: string[] = [];
      try {
        const sig = await fetch("/api/scheduled/sign", { method: "POST" }).then((r) => r.json()).catch(() => ({}));
        const done: { name: string; publicId?: string; url?: string; b64?: string }[] = [];
        let n = 0;
        const tick = () => setProgress(`Đang tải lên ${++n}/${files.length} tệp...`);
        // Cloudinary không dùng được: tệp nhỏ (≤3MB) gửi thẳng cho máy chủ để vẫn nhập được chữ
        const inline = async (f: File) => {
          const bytes = new Uint8Array(await f.arrayBuffer());
          let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
          done.push({ name: f.name, b64: btoa(bin) });
          tick();
        };
        // Tải thẳng lên Cloudinary (không qua máy chủ nên tệp được tới 10MB), 3 tệp song song
        const up = async (f: File) => {
          if (!sig.signature) { if (f.size <= 3 * 1024 * 1024) return inline(f); throw new Error("Cloudinary chưa dùng được, tệp trên 3MB chưa nhận được"); }
          const body = new FormData();
          body.append("file", f); body.append("api_key", sig.apiKey); body.append("timestamp", String(sig.timestamp)); body.append("signature", sig.signature); body.append("folder", sig.folder);
          const r = await fetch(`${sig.apiBase}/v1_1/${sig.cloudName}/raw/upload`, { method: "POST", body }).catch(() => null);
          const j = r ? await r.json().catch(() => ({})) : {};
          if (!r?.ok || !j.public_id) { if (f.size <= 3 * 1024 * 1024) return inline(f); throw new Error(`${j?.error?.message ?? "tải lên Cloudinary thất bại"} (tệp trên 3MB không gửi trực tiếp được)`); }
          done.push({ name: f.name, publicId: j.public_id, url: j.secure_url });
          tick();
        };
        setProgress(`Đang tải lên 0/${files.length} tệp...`);
        for (let i = 0; i < files.length; i += 3) {
          await Promise.all(files.slice(i, i + 3).map((f) => up(f).catch((e) => { errs.push(`${f.name}: ${e.message}`); })));
        }
        if (done.length) {
          setProgress("Đang đọc nội dung...");
          const res = await importUploadedAction({ kind: tab, files: done });
          if (reportResult(res)) errs.push(...(res.data?.errors ?? []));
        } else if (errs.length) toast.error("Không tải được tệp nào lên");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Có lỗi khi tải lên");
      }
      setProgress("");
      setErrors(errs);
      router.refresh();
    });
  };
  const act = (fn: () => Promise<Parameters<typeof reportResult>[0]>) => start(async () => { reportResult(await fn()); router.refresh(); });

  return (
    <div className="space-y-5">
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-border">
        {KINDS.map(([v, l]) => {
          const n = items.filter((i) => i.kind === v && (i.status === "REVIEW" || i.status === "PENDING")).length;
          return (
            <button key={v} role="tab" aria-selected={tab === v} onClick={() => { setTab(v); setErrors([]); }}
              className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium ${tab === v ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`}>
              {l}{n > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-white">{n}</span>}
            </button>
          );
        })}
      </div>

      <div key={tab} className="rounded-lg border border-border bg-white/85 p-3">
        <div role="button" tabIndex={0} aria-label="Chọn hoặc kéo thả tệp" aria-busy={pending}
          onClick={() => !pending && pick.current?.click()} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !pending && (e.preventDefault(), pick.current?.click())}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); if (!pending) uploadNow(e.dataTransfer.files); }}
          className={`flex items-center justify-center gap-3 rounded-md border-2 border-dashed px-4 py-5 text-center transition-colors ${pending ? "cursor-wait opacity-80" : "cursor-pointer"} ${over ? "border-primary bg-primary/10" : "border-border hover:border-primary/60 hover:bg-primary/5"}`}>
          <Upload className="size-5 shrink-0 text-primary" />
          <span className="text-sm">
            {pending ? <span className="font-medium text-primary">{progress || "Đang xử lý..."}</span>
              : <><span className="font-medium text-primary">Chọn tệp {tabLabel.toLowerCase()}</span> hoặc kéo thả vào đây <span className="text-xs text-muted">(.docx, .txt, .md · nhiều tệp · mỗi tệp 10MB)</span></>}
          </span>
          <input ref={pick} type="file" multiple accept=".docx,.txt,.md" className="hidden" onChange={(e) => { uploadNow(e.target.files); e.target.value = ""; }} />
        </div>
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-muted hover:text-foreground">Mẹo: ghi ngày đăng, đăng nhiều bài trong một tệp</summary>
          <div className="mt-2 space-y-1 text-muted">
            <p>Không ghi gì cũng được: bài sẽ đăng vào 8h sáng gần nhất (đổi ngày ngay trong bảng nếu cần). Muốn hẹn ngày, ghi đầu tệp <code>Ngày đăng: 12/12/2026</code> (và tùy chọn <code>Tiêu đề: …</code>), hoặc đặt ngày trong tên tệp, ví dụ <code>2026-12-12_thong-bao.docx</code>.</p>
            <p>Một tệp nhiều bài: ngăn cách bằng một dòng <code>---</code>, mỗi bài có ngày riêng.</p>
          </div>
        </details>
        {errors.length > 0 && <ul className="mt-2 list-disc space-y-0.5 rounded-md bg-warning/10 py-2 pl-7 pr-3 text-sm text-warning">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{tabLabel} <span className="font-normal text-muted">· {group.length} bài</span></h3>
        <div className="flex items-center gap-2 text-sm text-muted">
          <span className="max-sm:hidden">{fbEnabled ? "Facebook: 8h mỗi sáng lấy bài mới về “Chờ duyệt”" : "Facebook chưa kết nối"}</span>
          {tab === "NEWS" && <Button size="sm" variant="secondary" disabled={pending || !aiEnabled} onClick={() => act(() => weeklyDigestNowAction())}><Sparkles className="size-3.5" />Bản tin tuần (AI)</Button>}
          <Button size="sm" variant="secondary" disabled={pending || !fbEnabled} onClick={() => act(() => importFacebookNowAction())}><RefreshCw className="size-3.5" />Lấy bài Facebook</Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-white/85">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-left text-muted"><th className="p-3">Bài</th><th className="p-3">Loại</th><th className="p-3">Ngày đăng (8h)</th><th className="p-3">Trạng thái</th><th className="p-3" /></tr></thead>
          <tbody>
                        {group.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted">Chưa có bài nào trong mục “{tabLabel}”</td></tr>}
            {group.map((i) => {
              const [label, tone] = STATUS[i.status];
                const review = i.status === "REVIEW";
                const editable = i.status === "PENDING" || i.status === "FAILED" || review;
                return (
                  <tr key={i.id} className="border-b border-border last:border-0 align-top">
                    <td className="p-3"><div className="font-medium">{i.title}{i.aiDrafted && <span className="ml-2 inline-flex items-center gap-1 rounded bg-violet-500/15 px-1.5 py-0.5 align-middle text-xs font-medium text-violet-500"><Sparkles className="size-3" />AI soạn</span>}</div>{i.aiNote && <div className={`text-xs ${i.aiNote.includes("CẢNH BÁO") ? "text-warning" : "text-muted"}`}>{i.aiNote}</div>}<div className="text-xs text-muted">{i.sourceName}{i.sourceUrl && <a href={i.sourceUrl} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex items-center gap-0.5 text-primary"><ExternalLink className="size-3" />bài gốc</a>}</div>{i.error && <div className="text-xs text-danger">{i.error}</div>}</td>
                    <td className="p-3 whitespace-nowrap">
                      {editable ? <select defaultValue={i.kind} aria-label="Loại bài" className="rounded border border-border bg-transparent px-1.5 py-1" onChange={(e) => act(() => setScheduledKindAction(i.id, e.target.value))}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : tabLabel}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {editable ? <input type="date" defaultValue={i.date} className="rounded border border-border px-1.5 py-1"
                        onBlur={(e) => { if (e.target.value && e.target.value !== i.date) act(() => setScheduledDateAction(i.id, e.target.value)); }} /> : vn(i.date)}
                    </td>
                    <td className="p-3"><StatusBadge tone={tone}>{label}</StatusBadge></td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <Button size="sm" variant="ghost" onClick={() => setView(i)}><Eye className="size-3.5" />Xem trước</Button>
                      {review && <Button size="sm" variant="ghost" disabled={pending} onClick={() => act(() => approveFacebookAction(i.id, true))}><Check className="size-3.5" />Duyệt</Button>}
                      {editable && !review && <Button size="sm" variant="ghost" disabled={pending} onClick={() => act(() => publishScheduledNowAction(i.id))}><Send className="size-3.5" />Đăng ngay</Button>}
                      {editable && <Button size="sm" variant="ghost" disabled={pending} onClick={() => act(() => cancelScheduledAction(i.id))}><Ban className="size-3.5" />Hủy</Button>}
                      {!editable && <Button size="sm" variant="ghost" disabled={pending} aria-label="Xóa" onClick={() => act(() => deleteScheduledAction(i.id))}><Trash2 className="size-3.5" /></Button>}
                    </td>
                  </tr>
                );
            })}
          </tbody>
        </table>
      </div>
      <Modal open={!!view} onClose={() => setView(null)} title="Xem trước bài đăng" className="max-w-3xl">
        {view && (
          <article>
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-primary">{KIND_LABEL[view.kind] ?? view.kind}</p>
            <h2 className="text-2xl font-bold leading-snug">{view.title}</h2>
            <p className="mt-2 border-b border-border pb-3 text-sm text-muted">Đăng lúc 8h ngày {vn(view.date)} · Đăng bởi Trợ lý AI</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {view.coverUrl && <img src={view.coverUrl} alt="" className="my-4 max-h-80 w-full rounded border border-border object-contain" />}
            {view.aiNote && <p className="my-3 rounded bg-violet-500/10 p-2 text-sm">{view.aiNote}</p>}
            {view.summary && <p className="my-4 text-lg font-medium">{view.summary}</p>}
            <div className="mt-4 max-h-[55vh] overflow-y-auto rounded border border-border p-4">{view.preview}</div>
            {view.sourceUrl && <p className="mt-3 text-sm"><a href={view.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Mở bài gốc trên Facebook</a></p>}
          </article>
        )}
      </Modal>
    </div>
  );
}
