import { ExamRunner } from "@/components/ExamRunner";
import { Page } from "@/components/Page";
import { examParts } from "@/lib/assessment";
import { activeExam, examView } from "@/lib/exam-session";
import { studentSubject } from "@/lib/student-subject";

export default async function StudentExam() {
  const { st, subject } = await studentSubject();
  const active = await activeExam(st.id);
  const parts = examParts(subject).map((p) => ({ title: p.title, questions: p.sets.reduce((n, s) => n + s.questions.length, 0) }));
  const plan = subject.exam && parts.length ? { minutes: subject.exam.minutes, parts } : null;
  return (
    <Page slot title="Phòng thi thử" sub={subject.name} back={["Học tập", "/hoc"]}>
      <ExamRunner initial={active ? examView(active) : null} plan={plan} />
    </Page>
  );
}
