import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentAccount } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

const bodySchema = z.object({
  flags: z.array(z.number().int().min(1).max(1000)).max(1000),
  done: z.record(z.string().regex(/^\d{1,4}$/), z.boolean()).refine((d) => Object.keys(d).length <= 1000),
});

/** Tiến độ ôn thi lái xe của tài khoản khách. Người chưa đăng nhập hoặc không phải khách: trả guest=false để trang tự lưu trong trình duyệt. */
export async function GET() {
  const user = await getCurrentAccount();
  if (!user || user.role !== "GUEST") return NextResponse.json({ guest: false }, { headers: NO_STORE });
  const row = await db.gplxProgress.findUnique({ where: { userId: user.id }, select: { data: true } });
  return NextResponse.json({ guest: true, data: row?.data ?? null }, { headers: NO_STORE });
}

export async function PUT(req: Request) {
  const user = await getCurrentAccount();
  if (!user || user.role !== "GUEST") return NextResponse.json({ error: "Không có quyền" }, { status: 403, headers: NO_STORE });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400, headers: NO_STORE });
  await db.gplxProgress.upsert({ where: { userId: user.id }, create: { userId: user.id, data: parsed.data }, update: { data: parsed.data } });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
