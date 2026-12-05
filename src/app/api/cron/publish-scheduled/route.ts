import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_TAG } from "@/lib/cache";
import { facebookConfigured, importFacebookPosts } from "@/lib/services/facebook-import";
import { aiConfigured } from "@/lib/ai/gemini";
import { createWeeklyDigest } from "@/lib/services/ai-posts";
import { publishDuePosts } from "@/lib/services/scheduled-posts";

export const dynamic = "force-dynamic";

/** 8h sáng giờ Việt Nam (01:00 UTC): đăng các bài trong hàng đợi đã tới ngày. Cần CRON_SECRET như các cron khác. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret ? req.headers.get("authorization") !== `Bearer ${secret}` : process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const fb = facebookConfigured() ? await importFacebookPosts() : null; // bài Facebook vào hàng chờ duyệt, không tự đăng
  // Sáng thứ Hai (giờ VN): AI soạn bản tin tuần vào hàng chờ duyệt (không tự đăng)
  const monday = new Date(Date.now() + 7 * 3600_000).getUTCDay() === 1;
  const digest = monday && aiConfigured() ? await createWeeklyDigest().catch(() => ({ created: false, reason: "lỗi AI" })) : null;
  const r = await publishDuePosts();
  if (r.published) {
    revalidatePath("/", "layout");
    revalidateTag(PUBLIC_TAG, { expire: 0 });
  }
  return NextResponse.json({ published: r.published, failed: r.failed, facebook: fb, digest });
}
