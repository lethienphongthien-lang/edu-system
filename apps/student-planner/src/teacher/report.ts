import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { useTeacher } from './store';
import { averageOf, SUBMISSIONS, type GradeSheet, type GradingTask, type LessonLog, type TeachingClass } from './types';

function csvCell(value: string | number) {
  if (typeof value === 'number') return String(value);
  const safe = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export async function exportClassReport(group: TeachingClass, logs: LessonLog[], tasks: GradingTask[]) {
  const rows: (string | number)[][] = [
    ['Lớp', 'Môn', 'Học sinh', 'Tình trạng', 'Có mặt', 'Vắng', 'Có phép', 'Đi muộn',
      ...tasks.flatMap((task) => [`${task.title} - Tình trạng`, `${task.title} - Điểm`])],
    ...group.learners.map((learner) => {
      const marks = logs.map((log) => log.attendance[learner.id]);
      return [
        group.name, group.subject, learner.name, learner.inactive ? 'Đã rời lớp' : 'Đang học',
        ...(['present', 'absent', 'excused', 'late'] as const).map((mark) => marks.filter((value) => value === mark).length),
        ...tasks.flatMap((task) => {
          const review = task.reviews[learner.id];
          return [SUBMISSIONS[review?.status ?? 'pending'], review?.score ?? ''];
        }),
      ];
    }),
  ];

  await saveCsv(`bao-cao-lop-${group.id}.csv`, rows, 'Xuất báo cáo lớp');
}

/** Sổ điểm: thường xuyên / giữa kỳ / cuối kỳ và điểm trung bình từng học sinh */
export async function exportGradebook(group: TeachingClass, sheet: GradeSheet = {}) {
  const cols = Math.max(1, ...group.learners.map((l) => sheet[l.id]?.regular.length ?? 0));
  const rows: (string | number)[][] = [
    ['Lớp', 'Môn', 'Học sinh', ...Array.from({ length: cols }, (_, i) => `TX${i + 1}`), 'Giữa kỳ', 'Cuối kỳ', 'Trung bình'],
    ...group.learners.filter((l) => !l.inactive).map((l) => {
      const e = sheet[l.id];
      return [group.name, group.subject, l.name, ...Array.from({ length: cols }, (_, i) => e?.regular[i] ?? ''), e?.mid ?? '', e?.final ?? '', averageOf(e) ?? ''];
    }),
  ];
  await saveCsv(`so-diem-${group.id}.csv`, rows, 'Xuất sổ điểm');
}

/** Ghi CSV: web tải về, điện thoại mở hộp chia sẻ. Dòng đầu là thông tin giáo viên nếu đã có hồ sơ. */
async function saveCsv(name: string, body: (string | number)[][], title: string) {
  const { profile, semesters, currentSemesterId } = useTeacher.getState();
  const term = semesters.find((x) => x.id === currentSemesterId)?.name ?? '';
  const head: (string | number)[][] = profile?.name || profile?.school || profile?.department
    ? [['Giáo viên', profile.name, 'Trường', profile.school, 'Tổ/Bộ môn', profile.department, 'Học kỳ', term], []] : [['Học kỳ', term], []];
  const csv = '\uFEFF' + [...head, ...body].map((row) => row.map(csvCell).join(',')).join('\r\n');
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('Thiết bị chưa hỗ trợ chia sẻ tệp.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(csv);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: title });
}
