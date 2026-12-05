import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { apiBase, isCloudinaryConfigured, signUpload } from "@/lib/cloudinary";

/** Chữ ký để trình duyệt của Admin tải thẳng tệp .docx/.txt/.md (tới 10MB) lên Cloudinary, không qua máy chủ (Vercel giới hạn ~4,5MB mỗi yêu cầu). */
export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword || user.role !== "ADMIN") return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
  if (!isCloudinaryConfigured()) return NextResponse.json({ error: "Chưa cấu hình Cloudinary" }, { status: 503 });
  return NextResponse.json({ ...signUpload("documents"), apiBase: apiBase() }, { headers: { "Cache-Control": "no-store" } });
}
