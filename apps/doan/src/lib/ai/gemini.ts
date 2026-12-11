import "server-only";
import { UserError } from "@/lib/action";

// Danh sách model theo thứ tự thử: bản "lite" mới nhất trước (nhanh, ít bị quá tải), lỗi/quá tải/hết giờ thì chuyển sang model kế tiếp.
// gemini-2.5-flash đã ngừng cấp cho khóa mới. Có thể ép model đầu bằng biến GEMINI_MODEL.
const MODELS = [...new Set([process.env.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"].filter(Boolean) as string[])];
const BASE = process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com/v1beta"; // đổi được để thử bằng máy chủ giả

// Dự phòng/thay thế miễn phí: Groq (chuẩn OpenAI). Chỉ cần GROQ_API_KEY; đổi model bằng GROQ_MODEL.
const GROQ_MODELS = [...new Set([process.env.GROQ_MODEL, "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"].filter(Boolean) as string[])];
const GROQ_BASE = process.env.GROQ_API_BASE || "https://api.groq.com/openai/v1";

export const aiConfigured = () => !!(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY);

class Retry extends Error {}

async function callGroq(model: string, key: string, system: string, prompt: string, opts: { maxTokens?: number; temperature?: number; json?: boolean }): Promise<string> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 22_000);
  try {
    const res = await fetch(`${GROQ_BASE}/chat/completions`, {
      method: "POST", signal: ctl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model, temperature: opts.temperature ?? 0.7, max_tokens: (opts.maxTokens ?? 2048) + (model.includes("gpt-oss") ? 1500 : 0), // model suy luận tốn thêm token để "nghĩ"
        ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
        ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      }),
    });
    if (res.status === 401 || res.status === 403) throw new UserError("Khóa AI không hợp lệ hoặc chưa được cấp quyền. Hãy báo quản trị hệ thống kiểm tra GROQ_API_KEY");
    if (!res.ok) {
      console.error(`[groq] ${res.status} ${model}:`, (await res.text().catch(() => "")).slice(0, 500)); // không ghi khóa
      throw new Retry(String(res.status));
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Retry("empty");
    return text;
  } catch (e) {
    if (e instanceof UserError || e instanceof Retry) throw e;
    console.error(`[groq] ${model}:`, (e as Error).name === "AbortError" ? "hết giờ chờ" : (e as Error).message);
    throw new Retry("network");
  } finally { clearTimeout(timer); }
}

async function callModel(model: string, key: string, system: string, prompt: string, opts: { maxTokens?: number; temperature?: number; json?: boolean }): Promise<string> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 22_000);
  try {
    const res = await fetch(`${BASE}/models/${model}:generateContent`, {
      method: "POST", signal: ctl.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: opts.temperature ?? 0.7, maxOutputTokens: opts.maxTokens ?? 2048, ...(opts.json ? { responseMimeType: "application/json" } : {}) },
      }),
    });
    if (res.status === 400 || res.status === 401 || res.status === 403) throw new UserError("Khóa AI không hợp lệ hoặc chưa được cấp quyền. Hãy báo quản trị hệ thống kiểm tra GEMINI_API_KEY");
    if (!res.ok) {
      console.error(`[gemini] ${res.status} ${model}:`, (await res.text().catch(() => "")).slice(0, 500)); // không ghi khóa
      throw new Retry(String(res.status)); // 404, 429, 5xx: thử model khác
    }
    const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; promptFeedback?: { blockReason?: string } };
    if (json.promptFeedback?.blockReason) throw new UserError("Nội dung bị từ chối bởi bộ lọc an toàn của AI, hãy diễn đạt lại");
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    if (!text) throw new Retry("empty");
    return text;
  } catch (e) {
    if (e instanceof UserError || e instanceof Retry) throw e;
    console.error(`[gemini] ${model}:`, (e as Error).name === "AbortError" ? "hết giờ chờ" : (e as Error).message);
    throw new Retry("network");
  } finally { clearTimeout(timer); }
}

/** Gọi Gemini từ máy chủ (khóa API không bao giờ xuống trình duyệt). Tự thử model dự phòng khi quá tải hoặc hết giờ. */
export async function generateText(system: string, prompt: string, opts: { maxTokens?: number; temperature?: number; json?: boolean } = {}): Promise<string> {
  const key = process.env.GEMINI_API_KEY, groq = process.env.GROQ_API_KEY;
  if (!key && !groq) throw new UserError("Chưa bật trợ lý AI: quản trị hệ thống cần cấu hình GEMINI_API_KEY hoặc GROQ_API_KEY");
  // Gemini trước (nếu có khóa), lỗi/quá tải/hết hạn mức thì chuyển sang Groq.
  if (key) for (const m of MODELS) {
    try { return await callModel(m, key, system, prompt, opts); }
    catch (e) { if (!(e instanceof Retry)) { if (groq) break; throw e; } }
  }
  if (groq) for (const m of GROQ_MODELS) {
    try { return await callGroq(m, groq, system, prompt, opts); }
    catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new UserError("Trợ lý AI đang quá tải hoặc chưa phản hồi được, hãy thử lại sau ít phút. (Chi tiết lỗi ở nhật ký máy chủ, dòng [gemini])");
}
