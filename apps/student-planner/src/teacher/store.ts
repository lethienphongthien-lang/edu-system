import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { lessonKey } from './lessons';
import type { GradeEntry, GradeSheet, GradingTask, Learner, TeacherEvent, TeacherProfile, Material, Lesson, LessonLog, LessonPlan, LessonTime, Review, TeachingClass } from './types';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export type TeacherData = {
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

type TeacherStore = TeacherData & {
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
      classes: [],
      plans: [],
      logs: {},
      tasks: [],
      materials: [],
      events: [],
      grades: {},
      profile: { name: '', school: '', department: '' },
      reminders: false,
      saveClass: (fields, id) => {
        const classId = id ?? uid();
        set((state) => ({
          classes: id
            ? state.classes.map((item) => item.id === id ? { ...item, ...fields } : item)
            : [...state.classes, { ...fields, id: classId, learners: [] }],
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
            : [{ ...fields, id: materialId, updatedAt }, ...(state.materials ?? [])],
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
            ? (state.events ?? []).map((item) => item.id === id ? { ...fields, id } : item)
            : [...(state.events ?? []), { ...fields, id: eventId }],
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
