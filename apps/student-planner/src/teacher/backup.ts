import { File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { dayKey } from '../utils';
import { useTeacher, type TeacherData } from './store';
import type { TeacherProfile, TeacherSemester } from './types';

const APP = 'student-planner-teacher';

export function backupJson() {
  const { semesters, currentSemesterId, classes, plans, logs, tasks, materials, events, grades, profile, reminders } = useTeacher.getState();
  return JSON.stringify({ app: APP, version: 2, exportedAt: new Date().toISOString(), semesters, currentSemesterId, classes, plans, logs, tasks, materials, events, grades, profile, reminders });
}

/** Lưu bản sao lưu: web tải về, điện thoại mở hộp chia sẻ */
export async function exportBackup() {
  const name = `giao-vien-sao-luu-${dayKey()}.json`;
  const json = backupJson();
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('unavailable');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(json);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Sao lưu dữ liệu giáo viên' });
}

/** Chọn tệp sao lưu và trả về nội dung (undefined nếu hủy) */
export async function pickBackupText(): Promise<string | undefined> {
  const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false, type: ['application/json', 'text/plain', '*/*'] });
  if (res.canceled || !res.assets?.[0]) return;
  const a = res.assets[0];
  if (Platform.OS === 'web') return (await fetch(a.uri)).text();
  return new File(a.uri).text();
}

/** Khôi phục từ nội dung JSON; trả về thông báo lỗi nếu không hợp lệ */
export function restoreBackup(json: string): string | null {
  let d: any;
  try { d = JSON.parse(json); } catch { return 'Nội dung không phải JSON hợp lệ.'; }
  if (d?.app !== APP) return 'Đây không phải bản sao lưu dữ liệu giáo viên.';
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? v : []);
  const obj = <T extends object>(v: unknown): T => (v && typeof v === 'object' && !Array.isArray(v) ? v as T : {} as T);
  const semesters = arr<TeacherSemester>(d.semesters).filter((x) => x?.id && x?.name);
  const current = semesters.find((x) => x.id === d.currentSemesterId)?.id ?? semesters.find((x) => !x.archived)?.id ?? semesters[0]?.id;
  const data: Partial<TeacherData> = {
    ...(semesters.length && current ? { semesters, currentSemesterId: current } : {}),
    classes: arr(d.classes), plans: arr(d.plans), logs: obj(d.logs), tasks: arr(d.tasks),
    materials: arr(d.materials), events: arr(d.events), grades: obj(d.grades),
    profile: { name: '', school: '', department: '', ...obj<Partial<TeacherProfile>>(d.profile) },
    reminders: !!d.reminders,
  };
  useTeacher.getState().replaceAll(data);
  return null;
}
