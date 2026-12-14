import { notFound } from "next/navigation";
import { AssessmentResult } from "@/components/assessment-result";
import { Page } from "@/components/Page";
import type { Assessment } from "@/lib/assessment";
import { requireStudent } from "@/lib/auth";
import { one } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function AttemptDetail({ params }: { params: Promise<{ aid: string }> }) {
  const { aid } = await params;
  const student = await requireStudent();
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(aid)) notFound();
  const attempt = await one<{ title: string; detail: Assessment | null; created_at: Date }>(
    "SELECT title, detail, created_at FROM learn.attempt WHERE id=$1 AND student_id=$2", [aid, student.id]);
  if (!attempt?.detail) notFound();
  return <Page title={attempt.title} sub={formatDate(attempt.created_at)} back={["Kết quả", "/hoc/ket-qua"]}><AssessmentResult detail={attempt.detail} /></Page>;
}
