import { dayKey } from '../utils';
import type { Lesson, LessonPlan, LessonTime } from './types';

export function dateForDay(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

export function addDays(day: string, offset: number) {
  const date = dateForDay(day);
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}

export const lessonKey = (lesson: Pick<Lesson, 'planId' | 'originalDay'>) => `${lesson.planId}/${lesson.originalDay}`;

export function lessonFor(plan: LessonPlan, originalDay: string): Lesson | undefined {
  if (originalDay < plan.day || (plan.endsBefore && originalDay >= plan.endsBefore)) return;
  if (originalDay !== plan.day && (!plan.weekly || dateForDay(originalDay).getDay() !== dateForDay(plan.day).getDay())) return;
  const change = plan.changes[originalDay];
  if (change === null) return;
  const { day, start, end, room } = change ?? { day: originalDay, start: plan.start, end: plan.end, room: plan.room };
  return { day, start, end, room, classId: plan.classId, planId: plan.id, originalDay };
}

export function lessonsOn(plans: LessonPlan[], day: string): Lesson[] {
  const result: Lesson[] = [];
  for (const plan of plans) {
    const base = lessonFor(plan, day);
    if (base?.day === day) result.push(base);
    for (const [originalDay, change] of Object.entries(plan.changes)) {
      if (originalDay === day || change?.day !== day) continue;
      const moved = lessonFor(plan, originalDay);
      if (moved) result.push(moved);
    }
  }
  return result.sort((a, b) => a.start.localeCompare(b.start));
}

export function startsAt(lesson: Pick<LessonTime, 'day' | 'start'>) {
  const date = dateForDay(lesson.day);
  const [hour, minute] = lesson.start.split(':').map(Number);
  date.setHours(hour, minute);
  return date;
}

export const shortDay = (day: string) => dateForDay(day).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' });
export const longDay = (day: string) => dateForDay(day).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' });
