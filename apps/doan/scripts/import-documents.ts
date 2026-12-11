// Nhập hàng loạt PDF (thông báo, kế hoạch, tài liệu sinh hoạt) vào hàng đợi duyệt (ScheduledPost, trạng thái REVIEW).
// Preview (không ghi DB, xuất HTML ra thư mục --out):
//   node --env-file=.env --conditions=react-server --import tsx scripts/import-documents.ts <thư-mục-PDF> --out <thư-mục-xem-thử>
// Ghi vào hàng đợi: thêm --apply.   Bỏ AI (chỉ dùng quy tắc): thêm --no-ai.
// Chữ được giữ nguyên: AI chỉ thêm định dạng; nếu bản AI thêm/bớt chữ quá ngưỡng thì dùng bản quy tắc.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { db } from "../src/lib/db";
import { generateText } from "../src/lib/ai/gemini";
import { findKind } from "../src/lib/import-parse";
import { cleanHtml as sanitizeRich } from "../src/lib/sanitize";

const args = process.argv.slice(2);
const outIdx = args.indexOf("--out");
const outDir = outIdx >= 0 ? args[outIdx + 1] : "";
const dir = args.find((a, i) => !a.startsWith("--") && i !== (outIdx >= 0 ? outIdx + 1 : -1)) ?? "";
const apply = args.includes("--apply");
const useAi = !args.includes("--no-ai");
if (!dir) throw new Error("Thiếu thư mục PDF.");

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const words = (s: string) => s.replace(/<[^>]+>/g, " ").toLowerCase().normalize("NFC").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function pdfText(file: string) {
  let t = execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8", maxBuffer: 64 << 20 }).replace(/\f/g, "\n\n");
  if (t.replace(/\s/g, "").length < 200) { // PDF dạng ảnh: OCR từng trang
    const tmp = `/tmp/ocr-${createHash("md5").update(file).digest("hex").slice(0, 8)}`;
    execFileSync("pdftoppm", ["-r", "200", "-png", file, tmp]);
    t = readdirSync("/tmp").filter((f) => f.startsWith(basename(tmp) + "-")).sort().map((f) => execFileSync("tesseract", [`/tmp/${f}`, "-", "-l", "vie"], { encoding: "utf8" })).join("\n\n");
  }
  return t.replace(/\r/g, "").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
}

/** Bản dự phòng bằng quy tắc: nối dòng bị ngắt cứng thành đoạn, nhận mục đánh số/gạch đầu dòng. Giữ nguyên chữ. */
function ruleHtml(text: string) {
  const out: string[] = []; let list: string[] = []; let para: string[] = [];
  const flushP = () => { if (para.length) out.push(`<p>${esc(para.join(" "))}</p>`); para = []; };
  const flushL = () => { if (list.length) out.push(`<ul>${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`); list = []; };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) { flushP(); continue; }
    const bullet = /^[-•–+]\s+(.*)$/.exec(line);
    const head = /^(?:[IVX]{1,4}\.|\d+\.)\s+\S/.test(line) && line.length < 120 && !/[.;,]$/.test(line);
    if (bullet) { flushP(); list.push(bullet[1]); continue; }
    if (list.length && /^\s/.test(raw) && !head) { list[list.length - 1] += ` ${line}`; continue; }
    flushL();
    if (head) { flushP(); out.push(`<h3>${esc(line)}</h3>`); continue; }
    para.push(line);
  }
  flushP(); flushL();
  return out.join("");
}

const SYSTEM = `Bạn là biên tập viên dàn trang. Nhiệm vụ: chuyển văn bản trích từ PDF của Đoàn trường thành HTML đúng cấu trúc và định dạng của bản gốc.
QUY TẮC BẮT BUỘC:
- GIỮ NGUYÊN TỪNG CHỮ, số, ngày, tên người, tên lớp. Không viết lại, không tóm tắt, không sửa, không thêm nội dung.
- Chỉ được: nối các dòng bị ngắt cứng thành đoạn <p>; tiêu đề mục (I., II., 1., 2....) thành <h2>/<h3>; liệt kê thành <ul><li>/<ol><li>; bảng thành <table><thead><tbody><tr><th><td>; in đậm đúng chỗ gốc nhấn mạnh (chữ IN HOA, tiêu đề nhỏ) bằng <strong>.
- Được bỏ: số trang, và phần quốc hiệu/đầu trang lặp lại (tên cơ quan, "Số: .../KH-ĐTN").  Giữ lại ngày tháng và chữ ký cuối bài ("BTV Đoàn trường", "TM. BCH...").
- Chỉ dùng thẻ: p, h2, h3, strong, em, ul, ol, li, table, thead, tbody, tr, th, td, br. Không dùng markdown, không bọc trong \`\`\`.
- Chỉ trả về HTML của đoạn văn bản được đưa.`;

async function ai(system: string, prompt: string, opts: Parameters<typeof generateText>[2]) {
  for (let i = 0; i < 6; i++) {
    try { return await generateText(system, prompt, opts); }
    catch (e) { if (i === 5) throw e; await sleep(8000 * (i + 1)); } // hết hạn mức theo phút: chờ rồi thử lại
  }
  throw new Error("unreachable");
}

function chunks(text: string, max = 4500) {
  const res: string[] = []; let cur = "";
  for (const p of text.split(/\n{2,}/)) {
    if (cur && cur.length + p.length > max) { res.push(cur); cur = ""; }
    cur += (cur ? "\n\n" : "") + p;
  }
  if (cur) res.push(cur);
  return res;
}

/** So khớp chữ: thêm lạ ≤ 2%, bỏ ≤ 8% (đầu trang/số trang). */
function faithful(source: string, html: string) {
  const src = new Map<string, number>(); for (const w of words(source)) src.set(w, (src.get(w) ?? 0) + 1);
  const outW = words(html); let added = 0;
  for (const w of outW) { const n = src.get(w) ?? 0; if (n > 0) src.set(w, n - 1); else added++; }
  const dropped = [...src.values()].reduce((a, b) => a + b, 0);
  const total = Math.max(1, words(source).length);
  return { ok: added / Math.max(1, outW.length) <= 0.02 && dropped / total <= 0.08, added, dropped, total };
}

async function aiHtml(text: string) {
  const parts: string[] = [];
  for (const c of chunks(text)) {
    let html = (await ai(SYSTEM, `Văn bản:\n"""\n${c}\n"""`, { maxTokens: 5000, temperature: 0.1 })).replace(/^```(?:html)?\s*|\s*```$/g, "").trim();
    if (!faithful(c, html).ok) html = ruleHtml(c); // đoạn này AI làm sai: dùng bản quy tắc
    parts.push(html);
  }
  return parts.join("\n");
}

function meta(name: string) {
  const base = name.replace(/\.pdf$/i, "");
  const kind = findKind(base) ?? "NEWS";
  const full = /ng[àa]y\s+(\d{1,2})\s+th[áa]ng\s+(\d{1,2})\s+n[ăa]m\s+(\d{4})/i.exec(base);
  const month = /th[áa]ng\s+(\d{1,2})\s+n[ăa]m\s+(\d{4})/i.exec(base);
  const [y, m, d] = full ? [+full[3], +full[2], +full[1]] : month ? [+month[2], +month[1], 1] : [0, 0, 0];
  const date = y ? new Date(Date.UTC(y, m - 1, d) - 7 * 3600_000) : null; // 00:00 giờ Việt Nam
  const title = base.toLowerCase().replace(/(^|\s)\S/g, (s) => s.toUpperCase()).replace(/\s+Ngày\s+\d+.*$/i, "").trim();
  return { kind, date, base, label: full ? `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}` : month ? `${String(m).padStart(2, "0")}/${y}` : "" };
}

async function main() {
  const files = walk(dir).filter((f) => /\.pdf$/i.test(f)).sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  if (outDir) mkdirSync(outDir, { recursive: true });
  const seen = new Set<string>();
  const report: string[] = [];
  for (const file of files) {
    const name = basename(file);
    const m = meta(name);
    const text = pdfText(file);
    const key = `import-docs:${createHash("sha1").update(words(text).join(" ")).digest("hex")}`;
    if (seen.has(key) || await db.scheduledPost.findUnique({ where: { autoKey: key }, select: { id: true } })) { report.push(`BỎ QUA (trùng nội dung) ${name}`); continue; }
    seen.add(key);
    let html: string, used = "quy tắc", title = "", summary: string | null = null;
    if (useAi) {
      try { html = await aiHtml(text); used = "AI"; } catch (e) { html = ruleHtml(text); report.push(`  AI lỗi (${(e as Error).message.slice(0, 60)}), dùng quy tắc: ${name}`); }
    } else html = ruleHtml(text);
    html = sanitizeRich(html);
    // Tiêu đề: thông báo/tài liệu lấy từ tên tệp; kế hoạch lấy từ nội dung (dòng sau chữ "KẾ HOẠCH")
    title = m.kind === "ANNOUNCEMENT" ? `Thông báo số ${/S[ỐO]\s*(\d+)/i.exec(m.base)?.[1] ?? ""} (${m.label})`.replace("số  (", "(")
      : m.kind === "DOCUMENT" ? `Tài liệu sinh hoạt Chi đoàn tháng ${m.label}` : "";
    if (!title) {
      const lines = text.split("\n").map((l) => l.trim());
      const i = lines.findIndex((l) => /^K[ẾE]\s*HO[ẠA]CH$/i.test(l));
      const t = i >= 0 ? lines.slice(i + 1, i + 5).filter(Boolean) : [];
      const cut = t.findIndex((l) => /^(thực hiện|căn cứ|kính gửi)/i.test(l));
      title = i >= 0 && t.length ? `Kế hoạch ${(cut > 0 ? t.slice(0, cut) : t.slice(0, 2)).join(" ").replace(/\s+/g, " ")}` : m.base;
      title = title.replace(/^Kế hoạch\s+(?=[A-ZÀ-Ỵ]{3})/, "Kế hoạch ");
    }
    if (useAi && used === "AI") {
      const inSrc = (t: string, min: number) => { const sw = new Set(words(text)); const w = words(t); return w.length > 0 && w.filter((x) => sw.has(x)).length / w.length >= min; };
      try {
        const j = JSON.parse(await ai("Bạn đặt tiêu đề và tóm tắt văn bản hành chính của Đoàn trường. Chỉ dùng chữ và thông tin có trong văn bản, không thêm số liệu hay sự kiện nào khác.", `Trả về DUY NHẤT JSON {"title": "...", "summary": "..."}.\n- title: tiêu đề ngắn gọn (tối đa 120 ký tự), lấy từ tiêu đề/trích yếu của văn bản, viết hoa chữ đầu câu (không viết HOA TOÀN BỘ), bỏ số thứ tự văn bản.\n- summary: một câu (tối đa 200 ký tự) nêu nội dung chính.\n"""\n${text.slice(0, 3500)}\n"""`, { json: true, maxTokens: 500, temperature: 0.2 }));
        if (m.kind === "PLAN" && typeof j.title === "string" && inSrc(j.title, 0.9)) title = j.title.trim().replace(/\s+/g, " ").slice(0, 200);
        if (typeof j.summary === "string" && inSrc(j.summary, 0.8)) summary = j.summary.trim().slice(0, 300);
      } catch { /* giữ tiêu đề quy tắc, bỏ tóm tắt */ }
    }
    const f = faithful(text, html);
    report.push(`${m.kind.padEnd(12)} ${used.padEnd(8)} chữ ${f.total} (thêm ${f.added}, bỏ ${f.dropped})  ${m.date ? m.date.toISOString().slice(0, 10) : "?"}  ${title.slice(0, 70)}`);
    if (outDir) writeFileSync(join(outDir, name.replace(/\.pdf$/i, ".html")), `<meta charset="utf-8"><title>${esc(title)}</title><style>body{font:16px/1.6 sans-serif;max-width:760px;margin:24px auto}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px}</style><h1>${esc(title)}</h1><p><i>${esc(summary ?? "")}</i></p>${html}`);
    if (apply) {
      if (!m.date) { report.push(`  Không có ngày trong tên tệp, bỏ qua: ${name}`); continue; }
      await db.scheduledPost.create({ data: {
        status: "REVIEW", kind: m.kind, title: title.slice(0, 200), summary, content: html, scheduledFor: m.date, sourceName: name, autoKey: key,
        aiDrafted: used === "AI", aiNote: used === "AI" ? "AI dàn trang từ PDF (giữ nguyên chữ). Hãy đối chiếu với bản gốc trước khi đăng." : "Dàn trang tự động từ PDF. Hãy đối chiếu với bản gốc trước khi đăng.",
      } });
    }
    await sleep(useAi ? 1500 : 0);
  }
  console.log(report.join("\n"));
  console.log(apply ? "Đã ghi vào hàng đợi (REVIEW)." : "Chế độ xem thử, chưa ghi DB.");
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
