import {
  AndroidImportance, cancelScheduledNotificationAsync, getAllScheduledNotificationsAsync, getPermissionsAsync,
  requestPermissionsAsync, scheduleNotificationAsync, SchedulableTriggerInputTypes, setNotificationChannelAsync, setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync('default', {
      name: 'default',
      importance: AndroidImportance.HIGH,
    });
  }
  const cur = await getPermissionsAsync();
  if (cur.granted) return true;
  return (await requestPermissionsAsync()).granted;
}

export async function scheduleClass(
  subject: string,
  room: string,
  weekday: number,
  start: string,
  leadMin: number,
): Promise<string | undefined> {
  if (!(await ensurePermission())) return;
  const [h, m] = start.split(':').map(Number);
  let total = h * 60 + m - leadMin;
  let day = weekday;
  if (total < 0) {
    total += 1440;
    day = weekday === 1 ? 7 : weekday - 1;
  }
  return scheduleNotificationAsync({
    content: { title: `Sắp vào học: ${subject}`, body: `${start} · Phòng ${room || '?'}` },
    trigger: {
      type: SchedulableTriggerInputTypes.WEEKLY,
      weekday: day,
      hour: Math.floor(total / 60),
      minute: total % 60,
    },
  });
}

export async function scheduleAt(title: string, body: string, at: Date, data?: Record<string, unknown>): Promise<string | undefined> {
  if (at.getTime() <= Date.now() || !(await ensurePermission())) return;
  return scheduleNotificationAsync({
    content: { title, body, data },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date: at },
  });
}

export async function cancelNotificationsByKind(kind: string) {
  const all = await getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => n.content.data?.kind === kind).map((n) => cancelScheduledNotificationAsync(n.identifier)));
}

export const cancelSummaries = () => cancelNotificationsByKind('summary');

export async function scheduleDeadline(title: string, due: Date, hoursBefore: number) {
  return scheduleAt('Sắp đến hạn', title, new Date(due.getTime() - hoursBefore * 3600_000));
}

export async function notifyNow(title: string, body: string) {
  if (!(await ensurePermission())) return;
  await scheduleNotificationAsync({ content: { title, body }, trigger: null });
}

export const cancelNotif = async (id?: string) => {
  if (id) await cancelScheduledNotificationAsync(id).catch(() => {});
};
