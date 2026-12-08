import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { lessonKey } from './lessons';
import type { TeacherSemester, GradeEntry, GradeSheet, GradingTask, Learner, TeacherEvent, TeacherProfile, Material, Lesson, LessonLog, LessonPlan, LessonTime, Review, TeachingClass } from './types';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

const defaultSemesterName = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  return m >= 8 ? `HK1 ${y}–${y + 1}` : m >= 6 ? `Hè ${y}` : `HK2 ${y - 1}–${y}`;
};
const firstSemester = (): TeacherSemester => ({ id: 'hk-' + uid(), name: defaultSemesterName() });
const initialSemester = firstSemester();

export type TeacherData = {
  semesters: TeacherSemester[];
  currentSemesterId: string;
  classes: TeachingClass[];
  plans: LessonPlan[];
  logs: Record<string, LessonLog>;
  tasks: GradingTask[];
  materials: Material[];
  events: TeacherEvent[];
  grades: Record<string, GradeSheet>; // theo mã lớp
  profile: TeacherProfile;
  reminders: boolean;
};

/** Dữ liệu cũ chưa có học kỳ được gắn vào học kỳ đang chọn trước khi đổi sang học kỳ khác */
const pin = (state: TeacherData) => {
  const cur = state.currentSemesterId;
  const fix = <T extends { semesterId?: string }>(list: T[] | undefined) => (list ?? []).map((x) => x.semesterId ? x : { ...x, semesterId: cur });
  return { classes: fix(state.classes), materials: fix(state.materials), events: fix(state.events) };
};

type TeacherStore = TeacherData & {
  addSemester: (name: string, copyClasses: boolean) => string;
  setSemester: (id: string) => void;
  renameSemester: (id: string, name: string) => void;
  archiveSemester: (id: string, archived: boolean) => void;
  saveClass: (fields: Pick<TeachingClass, 'name' | 'subject' | 'grade'>, id?: string) => string;
  addLearners: (classId: string, names: string[]) => void;
  editLearner: (classId: string, learnerId: string, fields: Partial<Pick<Learner, 'name' | 'inactive'>>) => void;
  addPlan: (plan: Omit<LessonPlan, 'id' | 'changes' | 'endsBefore'>) => void;
  moveLesson: (lesson: Lesson, time: LessonTime | null) => void;
  stopPlan: (planId: string, day: string) => void;
  saveLog: (log: LessonLog) => void;
  saveTask: (fields: Pick<GradingTask, 'classId' | 'title' | 'due' | 'instructions'>, id?: string) => string;
  saveReview: (taskId: string, learnerId: string, review: Review) => void;
  saveMaterial: (fields: Pick<Material, 'classId' | 'grade' | 'subject' | 'title' | 'body' | 'files'>, id?: string) => string;
  deleteMaterial: (id: string) => void;
  setProfile: (profile: TeacherProfile) => void;
  setGrade: (classId: string, learnerId: string, entry: GradeEntry) => void;
  saveEvent: (fields: Omit<TeacherEvent, 'id'>, id?: string) => string;
  deleteEvent: (id: string) => void;
  replaceAll: (data: Partial<TeacherData>) => void;
  setReminders: (enabled: boolean) => void;
};

export const useTeacher = create<TeacherStore>()(
  persist(
    (set) => ({
      semesters: [initialSemester],
      currentSemesterId: initialSemester.id,
      classes: [],
      plans: [],
      logs: {},
      tasks: [],
      materials: [],
      events: [],
      grades: {},
      profile: { name: '', school: '', department: '' },
      reminders: false,
      addSemester: (name, copyClasses) => {
        const semester: TeacherSemester = { id: 'hk-' + uid(), name: name.trim() };
        set((state) => {
          const cur = state.currentSemesterId;
          const pinned = pin(state);
          const copies = copyClasses
            ? pinned.classes.filter((c) => c.semesterId === cur).map((c) => ({
              ...c, id: uid(), semesterId: semester.id,
              learners: c.learners.filter((l) => !l.inactive).map((l) => ({ id: uid(), name: l.name })),
            }))
            : [];
          return { ...pinned, semesters: [...state.semesters, semester], currentSemesterId: semester.id, classes: [...pinned.classes, ...copies] };
        });
        return semester.id;
      },
      setSemester: (id) => set((state) => ({ ...pin(state), currentSemesterId: id })),
      renameSemester: (id, name) => set((state) => ({ semesters: state.semesters.map((x) => x.id === id ? { ...x, name } : x) })),
      archiveSemester: (id, archived) => set((state) => ({ semesters: state.semesters.map((x) => x.id === id ? { ...x, archived } : x) })),
      saveClass: (fields, id) => {
        const classId = id ?? uid();
        set((state) => ({
          classes: id
            ? state.classes.map((item) => item.id === id ? { ...item, ...fields } : item)
            : [...state.classes, { ...fields, id: classId, semesterId: state.currentSemesterId, learners: [] }],
        }));
        return classId;
      },
      addLearners: (classId, names) => set((state) => ({
        classes: state.classes.map((item) => item.id === classId
          ? { ...item, learners: [...item.learners, ...names.map((name) => ({ name, id: uid() }))] }
          : item),
      })),
      editLearner: (classId, learnerId, fields) => set((state) => ({
        classes: state.classes.map((item) => item.id === classId
          ? { ...item, learners: item.learners.map((learner) => learner.id === learnerId ? { ...learner, ...fields } : learner) }
          : item),
      })),
      addPlan: (plan) => set((state) => ({ plans: [...state.plans, { ...plan, id: uid(), changes: {} }] })),
      moveLesson: (lesson, time) => set((state) => {
        const key = lessonKey(lesson);
        const log = state.logs[key];
        if (!time && log) return state;
        return {
          plans: state.plans.map((plan) => plan.id === lesson.planId
            ? { ...plan, changes: { ...plan.changes, [lesson.originalDay]: time } }
            : plan),
          logs: time && log ? { ...state.logs, [key]: { ...log, lesson: { ...lesson, ...time } } } : state.logs,
        };
      }),
      stopPlan: (id, day) => set((state) => ({
        plans: state.plans.map((plan) => plan.id === id ? { ...plan, endsBefore: day } : plan),
      })),
      saveLog: (log) => set((state) => ({ logs: { ...state.logs, [lessonKey(log.lesson)]: log } })),
      saveTask: (fields, id) => {
        const taskId = id ?? uid();
        set((state) => ({
          tasks: id
            ? state.tasks.map((item) => item.id === id ? { ...item, ...fields } : item)
            : [...state.tasks, { ...fields, id: taskId, reviews: {} }],
        }));
        return taskId;
      },
      saveReview: (taskId, learnerId, review) => set((state) => ({
        tasks: state.tasks.map((task) => task.id === taskId
          ? { ...task, reviews: { ...task.reviews, [learnerId]: review } }
          : task),
      })),
      saveMaterial: (fields, id) => {
        const materialId = id ?? uid();
        const updatedAt = new Date().toISOString();
        set((state) => ({
          materials: id
            ? state.materials.map((item) => item.id === id ? { ...item, ...fields, updatedAt } : item)
            : [{ ...fields, id: materialId, semesterId: state.currentSemesterId, updatedAt }, ...(state.materials ?? [])],
        }));
        return materialId;
      },
      deleteMaterial: (id) => set((state) => ({ materials: (state.materials ?? []).filter((item) => item.id !== id) })),
      setProfile: (profile) => set({ profile }),
      setGrade: (classId, learnerId, entry) => set((state) => ({
        grades: { ...state.grades, [classId]: { ...state.grades?.[classId], [learnerId]: entry } },
      })),
      saveEvent: (fields, id) => {
        const eventId = id ?? uid();
        set((state) => ({
          events: id
            ? (state.events ?? []).map((item) => item.id === id ? { ...fields, id, semesterId: item.semesterId } : item)
            : [...(state.events ?? []), { ...fields, id: eventId, semesterId: state.currentSemesterId }],
        }));
        return eventId;
      },
      deleteEvent: (id) => set((state) => ({ events: (state.events ?? []).filter((item) => item.id !== id) })),
      replaceAll: (data) => set(data),
      setReminders: (reminders) => set({ reminders }),
    }),
    { name: 'student-planner-teacher', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export const remainingToGrade = (task: GradingTask, group?: TeachingClass) =>
  group?.learners.filter((learner) => !learner.inactive && task.reviews[learner.id]?.status === 'received').length ?? 0;

type Scopable = Pick<TeacherData, 'classes' | 'plans' | 'tasks' | 'materials' | 'events' | 'semesters' | 'currentSemesterId'>;

/** Chỉ dữ liệu của học kỳ đang chọn: lớp, giáo án, lịch công tác; lịch dạy và bài chấm đi theo lớp. Dữ liệu cũ chưa có học kỳ thuộc học kỳ hiện tại. */
export function scopeOf(state: Scopable) {
  const cur = state.currentSemesterId;
  const inSem = (x: { semesterId?: string }) => (x.semesterId ?? cur) === cur;
  const classes = state.classes.filter(inSem);
  const ids = new Set(classes.map((c) => c.id));
  return {
    semester: state.semesters.find((x) => x.id === cur) ?? state.semesters[0],
    classes,
    plans: state.plans.filter((p) => ids.has(p.classId)),
    tasks: state.tasks.filter((t) => ids.has(t.classId)),
    materials: (state.materials ?? []).filter(inSem),
    events: (state.events ?? []).filter(inSem),
  };
}

/** Dùng thay cho useTeacher() ở các màn danh sách: cùng dữ liệu nhưng đã lọc theo học kỳ đang chọn */
export function useScopedTeacher() {
  const state = useTeacher();
  const { classes: c, plans: p, tasks: t, materials: m, events: e, semesters: sm, currentSemesterId: cur } = state;
  const scoped = useMemo(() => scopeOf({ classes: c, plans: p, tasks: t, materials: m, events: e, semesters: sm, currentSemesterId: cur }), [c, p, t, m, e, sm, cur]);
  return { ...state, ...scoped };
}
