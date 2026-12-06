import { redirect } from "next/navigation";
import { getViewer, libraryReturnTo } from "@/lib/auth";
import { getSchool } from "@/lib/school";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const next = libraryReturnTo(typeof params.next === "string" ? params.next : null);
  const [viewer, brand] = await Promise.all([getViewer(), getSchool()]);
  if (viewer) redirect(next);

  return (
    <LoginForm
      schoolName={brand.schoolName}
      logoUrl={brand.logoUrl}
      error={typeof params.error === "string" ? params.error : undefined}
      next={next}
    />
  );
}
