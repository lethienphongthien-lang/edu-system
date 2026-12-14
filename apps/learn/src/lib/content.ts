import type { Module, Subject } from "@/content/types";
import type { Grading } from "./grading";
import { one, rows } from "./db";

export type SubjectRow = { id: string; teacher_id: string; name: string; tagline: string; color: string; grading: Grading; exam: { minutes: number; modules: string[] } | null };
export type ModuleRow = { id: string; subject_id: string; position: number; kind: Module["kind"]; title: string; descr: string; color: string; config: { speakLang?: string; source?: string; visible?: boolean }; content: unknown[] };

export function toModule(r: ModuleRow): Module {
  const base = { slug: r.id, title: r.title, desc: r.descr, color: r.color };
  switch (r.kind) {
    case "quiz": return { ...base, kind: "quiz", sets: r.content as never };
    case "writing": return { ...base, kind: "writing", tasks: r.content as never };
    case "speaking": return { ...base, kind: "speaking", tasks: r.content as never };
    case "flashcards": return { ...base, kind: "flashcards", cards: r.content as never, speakLang: r.config.speakLang };
  }
}

export async function loadSubject(subjectId: string, studentView = false): Promise<{ row: SubjectRow; subject: Subject } | null> {
  const row = await one<SubjectRow>("SELECT * FROM learn.subject WHERE id=$1", [subjectId]);
  if (!row) return null;
  const mods = await rows<ModuleRow>("SELECT * FROM learn.module WHERE subject_id=$1 AND (NOT $2::boolean OR ((config->>'visible') IS DISTINCT FROM 'false' AND content <> '[]'::jsonb)) ORDER BY position, updated_at, id", [subjectId, studentView]);
  return {
    row,
    subject: { slug: row.id, name: row.name, tagline: row.tagline, color: row.color, grading: row.grading, exam: row.exam ?? undefined, modules: mods.map(toModule) },
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chỉ trả về môn thuộc giáo viên này. */
export const ownSubject = (teacherId: string, subjectId: string) =>
  !UUID.test(subjectId) ? Promise.resolve(null) : one<SubjectRow>("SELECT * FROM learn.subject WHERE id=$1 AND teacher_id=$2", [subjectId, teacherId]);
