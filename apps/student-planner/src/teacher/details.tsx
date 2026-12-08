import { useNavigation, useRoute, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { showAlert } from '../dialog';
import { Button, Card, Empty, ErrorText, Field, FormActions, Icon, Input, ListRow, Pill, Section, Segmented, useColors, useS } from '../ui';
import { dayKey } from '../utils';
import { lessonFor, lessonKey, longDay, shortDay, startsAt } from './lessons';
import { exportClassReport } from './report';
import type { TeacherRoutes } from './routes';
import { useTeacher } from './store';
import { ATTENDANCE, SUBMISSIONS, type AttendanceMark, type Learner } from './types';
import { TeacherPage } from './ui';

function LearnerEditor({ classId, learner, close }: { classId: string; learner: Learner; close: () => void }) {
  const editLearner = useTeacher((state) => state.editLearner);
  const [name, setName] = useState(learner.name);
  const [error, setError] = useState('');
  const save = () => {
    if (!name.trim()) return setError('Nhập tên học sinh.');
    editLearner(classId, learner.id, { name: name.trim() });
    close();
  };
  return (
    <View style={{ paddingVertical: 10 }}>
      <Field label="Họ và tên">
        <Input accessibilityLabel="Họ và tên học sinh" value={name} onChangeText={setName} style={{ marginBottom: 0 }} />
      </Field>
      <ErrorText text={error} />
      <FormActions submitLabel="Lưu tên" onSubmit={save} onCancel={close} />
      <Button title={learner.inactive ? 'Đưa lại vào lớp' : 'Ghi nhận đã rời lớp'} variant="secondary"
        onPress={() => { editLearner(classId, learner.id, { inactive: !learner.inactive }); close(); }} />
    </View>
  );
}

export function TeacherClassDetail() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { id } = useRoute<RouteProp<TeacherRoutes, 'TeacherClass'>>().params;
  const { classes, logs, tasks, addLearners } = useTeacher();
  const group = classes.find((item) => item.id === id);
  const [roster, setRoster] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [error, setError] = useState('');
  const c = useColors();
  const s = useS();

  if (!group) return <TeacherPage><Empty text="Không tìm thấy lớp." /></TeacherPage>;
  const classLogs = Object.values(logs).filter((log) => log.lesson.classId === id)
    .sort((a, b) => startsAt(b.lesson).getTime() - startsAt(a.lesson).getTime());
  const classTasks = tasks.filter((task) => task.classId === id);
  const active = group.learners.filter((learner) => !learner.inactive).length;
  const add = () => {
    const names = roster.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    if (!names.length) return setError('Nhập ít nhất một tên học sinh.');
    addLearners(id, names);
    setRoster('');
    setError('');
    setShowAdd(false);
  };
  const saveReport = async () => {
    try { await exportClassReport(group, classLogs, classTasks); }
    catch { showAlert('Không xuất được báo cáo', 'Kiểm tra khả năng chia sẻ tệp của thiết bị và thử lại.'); }
  };

  return (
    <TeacherPage>
      <Card>
        <Text style={s.h1}>{group.name}</Text>
        <Text style={[s.sub, { marginBottom: 10 }]}>{group.subject} · {active} học sinh</Text>
        <Button title="Sửa thông tin lớp" icon="create-outline" variant="secondary" onPress={() => nav.navigate('TeacherClassForm', { id })} />
        <Button title="Thêm tiết dạy" icon="calendar-outline" variant="secondary" onPress={() => nav.navigate('TeacherLessonForm', { classId: id })} />
        <Button title="Sổ điểm" icon="ribbon-outline" variant="secondary" onPress={() => nav.navigate('TeacherGradebook', { id })} />
        <Button title="Xuất CSV cho Excel" icon="download-outline" variant="secondary" onPress={saveReport} />
      </Card>

      <Section text="Danh sách học sinh" />
      <Button title={showAdd ? 'Đóng ô nhập danh sách' : 'Thêm học sinh'} icon={showAdd ? 'close' : 'add'} onPress={() => { setError(''); setShowAdd(!showAdd); }} />
      {showAdd && <Card>
        <Field label="Tên học sinh">
          <Input accessibilityLabel="Tên học sinh mới" placeholder="Mỗi tên trên một dòng" multiline value={roster} onChangeText={setRoster}
            style={{ minHeight: 76, marginBottom: 0, textAlignVertical: 'top' }} />
        </Field>
        <ErrorText text={error} />
        <Button title="Lưu danh sách" onPress={add} />
      </Card>}
      {group.learners.map((learner) => {
        const absent = classLogs.filter((log) => log.attendance[learner.id] === 'absent').length;
        const excused = classLogs.filter((log) => log.attendance[learner.id] === 'excused').length;
        return (
          <View key={learner.id}>
            <ListRow onPress={() => setEditingId(editingId === learner.id ? undefined : learner.id)}>
              <View style={{ flex: 1 }}>
                <Text style={[s.title, learner.inactive && { color: c.muted }]}>{learner.name}</Text>
                <Text style={s.sub}>{learner.inactive ? 'Đã rời lớp · ' : ''}{absent} vắng · {excused} có phép</Text>
              </View>
              <Icon name="create-outline" size={17} color={c.muted} />
            </ListRow>
            {editingId === learner.id && <LearnerEditor learner={learner} classId={id} close={() => setEditingId(undefined)} />}
          </View>
        );
      })}
      <Section text="Sổ dạy học" />
      {!classLogs.length && <Text style={s.sub}>Nội dung đã lưu từ từng tiết sẽ hiện ở đây.</Text>}
      {classLogs.map((log) => (
        <ListRow key={lessonKey(log.lesson)} onPress={() => nav.navigate('TeacherLesson', { planId: log.lesson.planId, originalDay: log.lesson.originalDay })}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{log.topic || 'Đã điểm danh'}</Text>
            <Text style={s.sub}>{longDay(log.lesson.day)} · {log.lesson.start}</Text>
          </View>
          <Icon name="chevron-forward" size={16} color={c.muted} />
        </ListRow>
      ))}
      <Section text="Bài cần theo dõi" />
      <Button title="Thêm bài cho lớp" variant="secondary" icon="add" onPress={() => nav.navigate('TeacherTaskForm', { classId: id })} />
      {classTasks.map((task) => (
        <ListRow key={task.id} onPress={() => nav.navigate('TeacherTask', { id: task.id })}>
          <Text style={[s.title, { flex: 1 }]}>{task.title}</Text><Text style={s.sub}>Hạn {shortDay(task.due)}</Text>
        </ListRow>
      ))}
    </TeacherPage>
  );
}

const attendanceOptions = (Object.keys(ATTENDANCE) as AttendanceMark[]).map((key) => ({ key, label: ATTENDANCE[key] }));

export function TeacherLessonDetail() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { planId, originalDay } = useRoute<RouteProp<TeacherRoutes, 'TeacherLesson'>>().params;
  const { plans, classes, logs, saveLog, moveLesson, stopPlan } = useTeacher();
  const old = logs[lessonKey({ planId, originalDay })];
  const plan = plans.find((item) => item.id === planId);
  const scheduled = plan ? lessonFor(plan, originalDay) : undefined;
  const lesson = scheduled ?? old?.lesson;
  const group = classes.find((item) => item.id === lesson?.classId);
  const [topic, setTopic] = useState(old?.topic ?? '');
  const [nextStep, setNextStep] = useState(old?.nextStep ?? '');
  const [attendance, setAttendance] = useState<Record<string, AttendanceMark>>(old?.attendance ?? {});
  const [error, setError] = useState('');
  const s = useS();
  const c = useColors();

  if (!lesson || !group) return <TeacherPage><Empty text="Buổi dạy này đã được bỏ khỏi lịch." /></TeacherPage>;

  const learners = group.learners.filter((learner) => !learner.inactive || attendance[learner.id]);
  const previous = Object.values(logs).filter((log) => log.lesson.classId === group.id && startsAt(log.lesson) < startsAt(lesson))
    .sort((a, b) => startsAt(b.lesson).getTime() - startsAt(a.lesson).getTime())[0];

  const save = () => {
    if (!old && !topic.trim() && !nextStep.trim() && !Object.keys(attendance).length) {
      setError('Ghi nội dung đã dạy hoặc điểm danh trước khi lưu.');
      return;
    }
    saveLog({ lesson, topic: topic.trim(), nextStep: nextStep.trim(), attendance });
    nav.goBack();
  };
  const stop = () => showAlert('Dừng lịch lặp?', 'Các buổi từ ngày này trở đi sẽ được bỏ khỏi lịch. Sổ đã ghi vẫn xem được trong lớp.', [
    { text: 'Hủy', style: 'cancel' },
    { text: 'Dừng lặp', style: 'destructive', onPress: () => { stopPlan(planId, originalDay); nav.goBack(); } },
  ]);

  return (
    <TeacherPage form>
      <Card style={{ backgroundColor: c.primarySoft, borderColor: c.primarySoft }}>
        <Text style={s.h1}>{group.subject} · {group.name}</Text>
        <Text style={s.sub}>{longDay(lesson.day)} · {lesson.start}–{lesson.end}{lesson.room ? ` · Phòng ${lesson.room}` : ''}</Text>
      </Card>
      {previous && (!!previous.topic || !!previous.nextStep) && (
        <Card>
          <Text style={s.title}>Tiết trước · {shortDay(previous.lesson.day)}</Text>
          {!!previous.topic && <Text style={s.sub}>{previous.topic}</Text>}
          {!!previous.nextStep && <Text style={s.sub}>Việc đã ghi cho tiết sau: {previous.nextStep}</Text>}
        </Card>
      )}

      <Field label="Nội dung đã dạy">
        <Input accessibilityLabel="Nội dung đã dạy" multiline placeholder="VD: Giải hệ phương trình, bài 1–3" value={topic} onChangeText={setTopic}
          style={{ minHeight: 86, marginBottom: 0, textAlignVertical: 'top' }} />
      </Field>
      <Field label="Tiết sau cần làm">
        <Input accessibilityLabel="Tiết sau cần làm" multiline value={nextStep} onChangeText={setNextStep}
          style={{ minHeight: 64, marginBottom: 0, textAlignVertical: 'top' }} />
      </Field>

      <Section text="Điểm danh" />
      {learners.length > 0 ? (
        <>
          <Text style={[s.sub, { marginBottom: 8 }]}>{learners.filter((learner) => attendance[learner.id]).length}/{learners.length} học sinh đã ghi</Text>
          <Button title="Đánh dấu có mặt cho các em chưa ghi" variant="secondary" icon="checkmark-done-outline"
            onPress={() => setAttendance((current) => ({
              ...Object.fromEntries(learners.filter((learner) => !learner.inactive).map((learner) => [learner.id, 'present' as const])),
              ...current,
            }))} />
          {learners.map((learner) => (
            <View key={learner.id} style={{ marginTop: 8 }}>
              <Text style={[s.title, { marginBottom: 6 }]}>{learner.name}{learner.inactive ? ' · Đã rời lớp' : ''}</Text>
              <Segmented<string> value={attendance[learner.id] ?? ''} options={attendanceOptions} onChange={(key) => setAttendance((current) => {
                const updated = { ...current };
                if (current[learner.id] === key) delete updated[learner.id];
                else updated[learner.id] = key as AttendanceMark;
                return updated;
              })} />
            </View>
          ))}
        </>
      ) : <Button title="Mở danh sách lớp" variant="secondary" onPress={() => nav.navigate('TeacherClass', { id: group.id })} />}

      <ErrorText text={error} />
      <FormActions submitLabel="Lưu sổ dạy" onSubmit={save} onCancel={nav.goBack} />

      {scheduled && <View style={{ marginTop: 10 }}>
        <Button title="Đổi lịch buổi này" variant="secondary" icon="calendar-outline" onPress={() => nav.navigate('TeacherLessonForm', { planId, originalDay })} />
        {!old && <Button title="Bỏ buổi này" variant="danger" onPress={() => showAlert('Bỏ buổi dạy này?', 'Những buổi khác trong lịch vẫn giữ nguyên.', [
          { text: 'Hủy', style: 'cancel' },
          { text: 'Bỏ buổi', style: 'destructive', onPress: () => { moveLesson(lesson, null); nav.goBack(); } },
        ])} />}
        {plan?.weekly && originalDay >= dayKey() && <Button title="Dừng lịch lặp từ buổi này" variant="secondary" onPress={stop} />}
      </View>}
    </TeacherPage>
  );
}

export function TeacherTaskDetail() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { id } = useRoute<RouteProp<TeacherRoutes, 'TeacherTask'>>().params;
  const { tasks, classes, saveReview } = useTeacher();
  const [filter, setFilter] = useState<'all' | 'received'>('all');
  const task = tasks.find((item) => item.id === id);
  const group = classes.find((item) => item.id === task?.classId);
  const c = useColors();
  const s = useS();
  if (!task || !group) return <TeacherPage><Empty text="Không tìm thấy bài này." /></TeacherPage>;

  const learners = group.learners.filter((learner) => !learner.inactive || task.reviews[learner.id]);
  const active = learners.filter((learner) => !learner.inactive);
  const entries = learners.filter((learner) => filter === 'all' || task.reviews[learner.id]?.status === 'received');

  return (
    <TeacherPage>
      <Card>
        <Text style={s.h1}>{task.title}</Text>
        <Text style={s.sub}>{group.name} · {group.subject} · Hạn {shortDay(task.due)}</Text>
        {!!task.instructions && <Text style={[s.sub, { marginTop: 10 }]}>{task.instructions}</Text>}
      </Card>
      <Text style={[s.sub, { marginBottom: 10 }]}>{active.filter((learner) => task.reviews[learner.id]?.status === 'graded').length}/{active.length} đã chấm</Text>
      <Button title="Sửa thông tin bài" icon="create-outline" variant="secondary" onPress={() => nav.navigate('TeacherTaskForm', { id })} />
      <Segmented value={filter} onChange={setFilter} options={[{ key: 'all', label: 'Tất cả học sinh' }, { key: 'received', label: 'Chờ chấm' }]} />
      {!learners.length && <Button title="Mở danh sách lớp" variant="secondary" onPress={() => nav.navigate('TeacherClass', { id: group.id })} />}
      {!!learners.length && !entries.length && <Text style={s.sub}>Không có bài đã nộp chờ chấm.</Text>}
      {entries.map((learner) => {
        const review = task.reviews[learner.id];
        const status = review?.status ?? 'pending';
        return (
          <Card key={learner.id}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <Text style={[s.title, { flexGrow: 1 }]}>{learner.name}</Text>
              <Pill color={status === 'graded' ? c.success : c.muted} text={SUBMISSIONS[status]} />
              {review?.score !== undefined && <Pill color={c.primary} text={`${review.score}/10`} />}
            </View>
            {status === 'pending' && !learner.inactive
              ? <Button variant="secondary" title="Đánh dấu đã nộp" onPress={() => saveReview(id, learner.id, { status: 'received', comment: review?.comment ?? '' })} />
              : null}
            <Button variant="secondary" title={status === 'graded' ? 'Sửa kết quả' : 'Ghi kết quả'} onPress={() => nav.navigate('TeacherReview', { taskId: id, learnerId: learner.id })} />
          </Card>
        );
      })}
    </TeacherPage>
  );
}
