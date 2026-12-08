import type { NoteFile } from '../types';

export type Learner = { id: string; name: string; inactive?: boolean };

export type TeachingClass = {
  id: string;
  name: string;
  subject: string;
  semesterId?: string;
  grade?: string; // khối, VD "11"; bỏ trống thì lấy số đầu tên lớp
  learners: Learner[];
};

export type LessonTime = { day: string; start: string; end: string; room: string };

export type LessonPlan = LessonTime & {
  id: string;
  classId: string;
  weekly: boolean;
  endsBefore?: string;
  changes: Record<string, LessonTime | null>;
};

export type Lesson = LessonTime & { planId: string; originalDay: string; classId: string };

export const ATTENDANCE = {
  present: 'Có mặt',
  absent: 'Vắng',
  excused: 'Có phép',
  late: 'Đi muộn',
} as const;

export type AttendanceMark = keyof typeof ATTENDANCE;

export type LessonLog = {
  lesson: Lesson;
  topic: string;
  nextStep: string;
  attendance: Record<string, AttendanceMark>;
};

export const SUBMISSIONS = {
  pending: 'Chưa nộp',
  received: 'Đã nộp',
  graded: 'Đã chấm',
} as const;

export type Review = { status: keyof typeof SUBMISSIONS; score?: number; comment: string };

export type GradingTask = {
  id: string;
  classId: string;
  title: string;
  due: string;
  instructions: string;
  reviews: Record<string, Review>;
};

/** Giáo án / bài giảng: nội dung soạn trực tiếp và/hoặc tệp đính kèm (PDF, Word, slide...) */
export type Material = {
  id: string;
  semesterId?: string;
  classId?: string;
  grade?: string; // khối (dùng khi không gắn lớp cụ thể)
  subject?: string; // môn (dùng khi không gắn lớp cụ thể)
  title: string;
  body: string;
  files: NoteFile[];
  updatedAt: string;
};

/** Khối của lớp: nhập tay, hoặc suy từ số đầu tên lớp (11A2 → 11) */
export const gradeOf = (group?: Pick<TeachingClass, 'name' | 'grade'>) =>
  group?.grade?.trim() || group?.name.trim().match(/^\d{1,2}/)?.[0] || undefined;

export type TeacherProfile = { name: string; school: string; department: string };

/** Điểm một học sinh: thường xuyên (hệ số 1, nhiều cột), giữa kỳ (hệ số 2), cuối kỳ (hệ số 3) */
export type GradeEntry = { regular: number[]; mid?: number; final?: number };
export type GradeSheet = Record<string, GradeEntry>; // theo mã học sinh

export function averageOf(entry?: GradeEntry): number | undefined {
  if (!entry) return;
  let sum = entry.regular.reduce((a, b) => a + b, 0);
  let weight = entry.regular.length;
  if (entry.mid !== undefined) { sum += entry.mid * 2; weight += 2; }
  if (entry.final !== undefined) { sum += entry.final * 3; weight += 3; }
  return weight ? Math.round((sum / weight) * 10) / 10 : undefined;
}

export const EVENT_KINDS = {
  invigilate: { label: 'Coi thi', icon: 'eye-outline' },
  exam: { label: 'Ra đề / chấm thi', icon: 'document-text-outline' },
  meeting: { label: 'Họp', icon: 'people-outline' },
  pd: { label: 'Sinh hoạt chuyên môn', icon: 'school-outline' },
  other: { label: 'Việc khác', icon: 'flag-outline' },
} as const;
export type EventKind = keyof typeof EVENT_KINDS;

/** Lịch công tác: coi thi, họp, sinh hoạt chuyên môn... */
export type TeacherEvent = {
  id: string;
  semesterId?: string;
  kind: EventKind;
  title: string;
  day: string;
  start: string;
  end: string;
  room: string;
  note: string;
  remind: boolean;
};

export type TeacherSemester = { id: string; name: string; archived?: boolean };
