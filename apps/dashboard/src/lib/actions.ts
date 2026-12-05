"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ssoClearCookie } from "@edu/auth";

/** Đăng xuất: xóa cookie cầu nối nên cả EduConnect và Cổng Đoàn cũng hết phiên (phiên của chúng gắn với cookie này). */
export async function logout() {
  const c = ssoClearCookie();
  (await cookies()).set(c.name, c.value, c.options);
  redirect(`${(process.env.EDUCONNECT_URL ?? "http://localhost:3001").replace(/\/$/, "")}/login`);
}
