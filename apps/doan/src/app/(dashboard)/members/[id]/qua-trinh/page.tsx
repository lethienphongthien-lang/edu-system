import { redirect } from "next/navigation";

/** Đường dẫn cũ: chuyển sang trang mới /growth/[id]. */
export default async function OldJourneyRedirect({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/growth/${(await params).id}`);
}
