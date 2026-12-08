import { AppState, Platform } from 'react-native';
import { cancelNotificationsByKind, ensurePermission, scheduleAt } from '../notifications';
import { dayKey } from '../utils';
import { addDays, lessonsOn, startsAt } from './lessons';
import { scopeOf, useTeacher } from './store';

const KIND = 'teacher-lesson';
const EVENT_KIND = 'teacher-event';
const EVENT_LEAD_MINUTES = 60;
const HORIZON_DAYS = 7;
const LEAD_MINUTES = 15;

export function startTeacherReminders() {
  if (Platform.OS === 'web') return () => {};
  let dirty = false;
  let running = false;
  let disposed = false;

  const trigger = async () => {
    dirty = true;
    if (running) return;
    running = true;
    try {
      while (dirty && !disposed) {
        dirty = false;
        try {
          await cancelNotificationsByKind(KIND);
          await cancelNotificationsByKind(EVENT_KIND);
          const state = useTeacher.getState();
          const { reminders } = state;
          const { classes, plans, events } = scopeOf(state);
          if (!reminders) continue;
          const nowE = new Date();
          const soon = (events ?? []).filter((e) => e.remind)
            .map((e) => ({ e, at: new Date(startsAt(e).getTime() - EVENT_LEAD_MINUTES * 60_000) }))
            .filter(({ at }) => at > nowE).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 20);
          if (soon.length && (await ensurePermission())) {
            for (const { e, at } of soon) {
              if (dirty || disposed) break;
              await scheduleAt(`${e.title} lúc ${e.start}`, e.room ? `Phòng ${e.room}` : 'Sắp đến giờ', at, { kind: EVENT_KIND });
            }
          }
          if (!plans.length) continue;
          const now = new Date();
          const days = Array.from({ length: HORIZON_DAYS }, (_, index) => addDays(dayKey(now), index));
          const upcoming = days.flatMap((day) => lessonsOn(plans, day))
            .map((lesson) => ({ lesson, at: new Date(startsAt(lesson).getTime() - LEAD_MINUTES * 60_000) }))
            .filter(({ at }) => at > now)
            .slice(0, 24);
          if (!upcoming.length || !(await ensurePermission())) continue;
          for (const { lesson, at } of upcoming) {
            if (dirty || disposed) break;
            const group = classes.find((item) => item.id === lesson.classId);
            if (group) await scheduleAt(`Sắp dạy ${group.subject} · ${group.name}`,
              `${lesson.start}${lesson.room ? ` · Phòng ${lesson.room}` : ''}`, at, { kind: KIND });
          }
        } catch {
          // Có thể nhập lịch dạy khi thiết bị không hỗ trợ lên lịch thông báo.
        }
      }
    } finally {
      running = false;
    }
  };

  const unsubscribe = useTeacher.subscribe((state, old) => {
    if (state.reminders !== old.reminders || state.plans !== old.plans || state.classes !== old.classes || state.events !== old.events || state.currentSemesterId !== old.currentSemesterId) void trigger();
  });
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active' && useTeacher.getState().reminders) void trigger();
  });
  if (useTeacher.getState().reminders) void trigger();
  return () => { disposed = true; unsubscribe(); appState.remove(); };
}
