import { notFound } from "next/navigation";
import { submitWriting } from "@/actions/writing";
import { rows } from "@/lib/db";
import { submitQuiz } from "@/actions/student";
import { FlashRunner } from "@/components/FlashRunner";
import { Page } from "@/components/Page";
import { QuizRunner } from "@/components/QuizRunner";
import { SpeakingRunner } from "@/components/SpeakingRunner";
import { WritingRunner } from "@/components/WritingRunner";
import { publicParts } from "@/lib/assessment";
import { studentSubject } from "@/lib/student-subject";

export const dynamic = "force-dynamic";

export default async function StudentModule({ params }: { params: Promise<{ mid: string }> }) {
  const { st, subject: s } = await studentSubject();
  const { mid } = await params;
  const m = s.modules.find((x) => x.slug === mid);
  if (!m) notFound();
  const submissions = m.kind === "writing" ? await rows<{ id: string; task_id: string }>(
    "SELECT id, task_id FROM learn.writing_submission WHERE student_id=$1 AND module_id=$2", [st.id, m.slug]) : [];
  return (
    <Page title={m.title} sub={m.desc} back={[s.name, "/hoc"]}>
      {m.kind === "quiz" && <QuizRunner sets={publicParts([{ id: m.slug, title: m.title, sets: m.sets }])[0].sets} submit={submitQuiz.bind(null, m.slug)} />}
      {m.kind === "writing" && <WritingRunner student={st.id} subject={s.slug} module={m.slug} tasks={m.tasks} submitted={Object.fromEntries(submissions.map((r) => [r.task_id, r.id]))} send={submitWriting.bind(null, m.slug)} />}
      {m.kind === "speaking" && <SpeakingRunner tasks={m.tasks} />}
      {m.kind === "flashcards" && <FlashRunner student={st.id} module={m.slug} subject={s.slug} cards={m.cards} speakLang={m.speakLang} />}
    </Page>
  );
}
