import "server-only";
import { prisma } from "@/lib/prisma";
import type { Filters } from "@/lib/filters";
import { tally } from "./common";

export async function exams(f: Filters) {
  const now = new Date();
  const since = new Date(now.getTime() - 30 * 86_400_000);
  const events = await prisma.examEvent.findMany({
    where: { academicTerm: { academicYearId: f.yearId }, ...(f.gradeId ? { gradeLevelId: f.gradeId } : {}) },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, title: true, category: true, status: true, gradeLevel: { select: { gradeName: true } }, academicTerm: { select: { termName: true } },
      papers: { select: { id: true, startsAt: true, endsAt: true, subject: { select: { subjectName: true } }, rooms: { select: { label: true, _count: { select: { invigilators: true, seats: true } } } } } },
    },
  });
  const papers = events.flatMap((e) => e.papers.map((p) => ({ ...p, event: e.title, grade: e.gradeLevel.gradeName, status: e.status })));
  const published = papers.filter((p) => p.status === "PUBLISHED");
  const upcoming = published.filter((p) => p.endsAt >= now).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const rooms = published.flatMap((p) => p.rooms.map((r) => ({ paper: p, room: r })));
  const lacking = rooms.filter(({ paper, room }) => paper.endsAt >= now && room._count.invigilators < 2);
  const violations = await prisma.examViolation.findMany({ where: { createdAt: { gte: since } }, select: { type: true } });
  const STATUS: Record<string, string> = { DRAFT: "Nháp", PUBLISHED: "Đã công bố", CANCELLED: "Đã hủy" };
  return {
    events: events.length,
    byStatus: tally(events.map((e) => STATUS[e.status] ?? e.status)),
    upcoming: upcoming.slice(0, 20).map((p) => ({
      event: p.event, grade: p.grade, subject: p.subject.subjectName, startsAt: p.startsAt, endsAt: p.endsAt,
      rooms: p.rooms.length, seats: p.rooms.reduce((s, r) => s + r._count.seats, 0),
      short: p.rooms.filter((r) => r._count.invigilators < 2).length,
    })),
    upcomingCount: upcoming.length,
    lacking: lacking.map(({ paper, room }) => ({ event: paper.event, subject: paper.subject.subjectName, room: room.label, startsAt: paper.startsAt, have: room._count.invigilators })),
    violations30: violations.length,
    violationTypes: tally(violations.map((v) => v.type), 8),
    list: events.slice(0, 15).map((e) => ({ title: e.title, category: e.category, grade: e.gradeLevel.gradeName, term: e.academicTerm.termName, status: STATUS[e.status] ?? e.status, papers: e.papers.length })),
  };
}
