import { notFound } from "next/navigation";
import { requireStudent } from "./auth";
import { loadSubject } from "./content";

/** Môn của lớp mà học sinh đang tham gia. */
export async function studentSubject() {
  const st = await requireStudent();
  const s = await loadSubject(st.subjectId, true);
  if (!s) notFound();
  return { st, ...s };
}
