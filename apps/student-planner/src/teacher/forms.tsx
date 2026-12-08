import { StackActions, useNavigation, useRoute, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { useState } from 'react';
import { Text } from 'react-native';
import { showAlert } from '../dialog';
import { Empty, ErrorText, Field, FormActions, Input, Segmented, useS } from '../ui';
import { dayKey } from '../utils';
import { addDays, lessonFor, lessonKey, lessonsOn, longDay } from './lessons';
import type { TeacherRoutes } from './routes';
import { useScopedTeacher, useTeacher } from './store';
import { gradeOf, SUBMISSIONS, type Review } from './types';
import { ClassSelect, DayField, TeacherPage, TimeFields } from './ui';

export function TeacherClassForm() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { id } = useRoute<RouteProp<TeacherRoutes, 'TeacherClassForm'>>().params ?? {};
  const { classes, saveClass, addLearners } = useTeacher();
  const old = classes.find((item) => item.id === id);
  const [name, setName] = useState(old?.name ?? '');
  const [subject, setSubject] = useState(old?.subject ?? '');
  const [grade, setGrade] = useState(old?.grade ?? '');
  const [roster, setRoster] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    if (!name.trim() || !subject.trim()) return setError('Nhập tên lớp và môn dạy.');
    const classId = saveClass({ name: name.trim(), subject: subject.trim(), grade: grade.trim() || undefined }, id);
    const names = roster.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    if (names.length) addLearners(classId, names);
    if (id) nav.goBack();
    else nav.dispatch(StackActions.replace('TeacherClass', { id: classId }));
  };

  return (
    <TeacherPage form>
      <Field label="Tên lớp *"><Input accessibilityLabel="Tên lớp" placeholder="VD: 11A2" value={name} onChangeText={setName} style={{ marginBottom: 0 }} /></Field>
      <Field label="Môn dạy *"><Input accessibilityLabel="Môn dạy" placeholder="VD: Toán" value={subject} onChangeText={setSubject} style={{ marginBottom: 0 }} /></Field>
      <Field label="Khối">
        <Input accessibilityLabel="Khối" placeholder={gradeOf({ name, grade: '' }) ? `Tự nhận: khối ${gradeOf({ name, grade: '' })}` : 'VD: 11'} keyboardType="number-pad" maxLength={2}
          value={grade} onChangeText={setGrade} style={{ marginBottom: 0 }} />
      </Field>
      {!id && <Field label="Danh sách học sinh">
        <Input accessibilityLabel="Danh sách học sinh" placeholder="Nhập hoặc dán mỗi tên trên một dòng" multiline value={roster} onChangeText={setRoster}
          style={{ minHeight: 100, marginBottom: 0, textAlignVertical: 'top' }} />
      </Field>}
      <ErrorText text={error} />
      <FormActions submitLabel={id ? 'Lưu thay đổi' : 'Thêm lớp dạy'} onSubmit={submit} onCancel={nav.goBack} />
    </TeacherPage>
  );
}

export function TeacherLessonForm() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const params = useRoute<RouteProp<TeacherRoutes, 'TeacherLessonForm'>>().params ?? {};
  const { plans, classes, addPlan, moveLesson } = useScopedTeacher();
  const plan = plans.find((item) => item.id === params.planId);
  const lesson = plan && params.originalDay ? lessonFor(plan, params.originalDay) : undefined;
  const [classId, setClassId] = useState(lesson?.classId ?? params.classId ?? classes[0]?.id ?? '');
  const [day, setDay] = useState(() => lesson?.day ?? params.day ?? dayKey());
  const [start, setStart] = useState(lesson?.start ?? '07:30');
  const [end, setEnd] = useState(lesson?.end ?? '08:15');
  const [room, setRoom] = useState(lesson?.room ?? '');
  const [repeat, setRepeat] = useState<'once' | 'weekly'>('weekly');
  const [error, setError] = useState('');
  const s = useS();

  if (!classes.length) return <TeacherPage><Empty text="Thêm lớp trước khi xếp lịch dạy." action={{ label: 'Thêm lớp dạy', onPress: () => nav.navigate('TeacherClassForm') }} /></TeacherPage>;
  if (params.planId && !lesson) return <TeacherPage><Empty text="Buổi dạy đã được bỏ khỏi lịch." /></TeacherPage>;

  const submit = () => {
    if (!classes.some((group) => group.id === classId)) return setError('Chọn lớp cho tiết dạy.');
    if (end <= start) return setError('Giờ kết thúc phải sau giờ bắt đầu.');
    const time = { day, start, end, room: room.trim() };
    const save = () => {
      if (lesson) moveLesson(lesson, time);
      else addPlan({ ...time, classId, weekly: repeat === 'weekly' });
      nav.goBack();
    };
    const conflict = lessonsOn(plans, day).find((item) =>
      (!lesson || lessonKey(item) !== lessonKey(lesson)) && item.start < end && item.end > start);
    if (conflict) {
      const group = classes.find((item) => item.id === conflict.classId);
      showAlert('Trùng giờ dạy', `Trùng với ${group?.name ?? 'một tiết khác'} (${conflict.start}–${conflict.end}).`, [
        { text: 'Sửa giờ', style: 'cancel' },
        { text: 'Vẫn lưu', onPress: save },
      ]);
    } else save();
  };

  return (
    <TeacherPage form>
      {lesson ? <Text style={[s.sub, { marginBottom: 12 }]}>Đổi ngày, giờ hoặc phòng của buổi {longDay(lesson.day)}.</Text>
        : <ClassSelect classes={classes} value={classId} onChange={setClassId} />}
      <DayField label={lesson ? 'Ngày dạy mới' : 'Ngày dạy'} value={day} onChange={(date) => setDay(dayKey(date))} />
      <TimeFields start={start} end={end} setStart={setStart} setEnd={setEnd} />
      <Field label="Phòng dạy"><Input accessibilityLabel="Phòng dạy" placeholder="VD: A203" value={room} onChangeText={setRoom} style={{ marginBottom: 0 }} /></Field>
      {!lesson && <Field label="Lặp lại">
        <Segmented value={repeat} onChange={setRepeat} options={[{ key: 'once', label: 'Một buổi' }, { key: 'weekly', label: 'Hằng tuần' }]} />
      </Field>}
      <ErrorText text={error} />
      <FormActions submitLabel={lesson ? 'Lưu lịch mới' : 'Thêm tiết dạy'} onSubmit={submit} onCancel={nav.goBack} />
    </TeacherPage>
  );
}

export function TeacherTaskForm() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const params = useRoute<RouteProp<TeacherRoutes, 'TeacherTaskForm'>>().params ?? {};
  const { classes, tasks, saveTask } = useScopedTeacher();
  const old = tasks.find((item) => item.id === params.id);
  const [classId, setClassId] = useState(old?.classId ?? params.classId ?? classes[0]?.id ?? '');
  const [title, setTitle] = useState(old?.title ?? '');
  const [due, setDue] = useState(() => old?.due ?? addDays(dayKey(), 7));
  const [instructions, setInstructions] = useState(old?.instructions ?? '');
  const [error, setError] = useState('');
  const s = useS();

  if (!classes.length) return <TeacherPage><Empty text="Thêm lớp trước khi theo dõi bài nộp." action={{ label: 'Thêm lớp dạy', onPress: () => nav.navigate('TeacherClassForm') }} /></TeacherPage>;

  const submit = () => {
    if (!title.trim() || !classId) return setError('Nhập tên bài và chọn lớp.');
    const id = saveTask({ classId, title: title.trim(), due, instructions: instructions.trim() }, old?.id);
    if (old) nav.goBack();
    else nav.dispatch(StackActions.replace('TeacherTask', { id }));
  };

  return (
    <TeacherPage form>
      <Field label="Tên bài *"><Input accessibilityLabel="Tên bài" placeholder="VD: Bài kiểm tra chương 1" value={title} onChangeText={setTitle} style={{ marginBottom: 0 }} /></Field>
      {old ? <Text style={[s.sub, { marginBottom: 10 }]}>Lớp {classes.find((group) => group.id === classId)?.name}</Text>
        : <ClassSelect classes={classes} value={classId} onChange={setClassId} />}
      <DayField label="Hạn nộp" value={due} onChange={(date) => setDue(dayKey(date))} />
      <Field label="Yêu cầu hoặc tiêu chí chấm">
        <Input accessibilityLabel="Yêu cầu hoặc tiêu chí chấm" multiline value={instructions} onChangeText={setInstructions}
          style={{ minHeight: 90, marginBottom: 0, textAlignVertical: 'top' }} />
      </Field>
      <ErrorText text={error} />
      <FormActions submitLabel={old ? 'Lưu thay đổi' : 'Thêm bài'} onSubmit={submit} onCancel={nav.goBack} />
    </TeacherPage>
  );
}

export function TeacherReviewForm() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { taskId, learnerId } = useRoute<RouteProp<TeacherRoutes, 'TeacherReview'>>().params;
  const { tasks, classes, saveReview } = useTeacher();
  const task = tasks.find((item) => item.id === taskId);
  const learner = classes.find((group) => group.id === task?.classId)?.learners.find((item) => item.id === learnerId);
  const old = task?.reviews[learnerId];
  const [status, setStatus] = useState<Review['status']>(old?.status ?? 'pending');
  const [score, setScore] = useState(old?.score === undefined ? '' : String(old.score));
  const [comment, setComment] = useState(old?.comment ?? '');
  const [error, setError] = useState('');
  const s = useS();

  if (!task || !learner) return <TeacherPage><Empty text="Không tìm thấy bài hoặc học sinh này." /></TeacherPage>;

  const submit = () => {
    const parsed = status === 'graded' && score.trim() ? Number(score.trim().replace(',', '.')) : undefined;
    if (parsed !== undefined && (!Number.isFinite(parsed) || parsed < 0 || parsed > 10)) return setError('Nhập điểm từ 0 đến 10.');
    saveReview(taskId, learnerId, { status, score: parsed, comment: comment.trim() });
    nav.goBack();
  };

  return (
    <TeacherPage form>
      <Text style={[s.h1, { marginBottom: 4 }]}>{learner.name}</Text>
      <Text style={[s.sub, { marginBottom: 16 }]}>{task.title}</Text>
      <Field label="Tình trạng">
        <Segmented value={status} onChange={(value) => { setStatus(value); setError(''); }}
          options={(Object.keys(SUBMISSIONS) as Review['status'][]).map((key) => ({ key, label: SUBMISSIONS[key] }))} />
      </Field>
      {status === 'graded' && <Field label="Điểm (thang 10)"><Input accessibilityLabel="Điểm" keyboardType="decimal-pad" value={score}
        onChangeText={(value) => { setScore(value); setError(''); }} style={{ marginBottom: 0 }} /></Field>}
      <Field label="Nhận xét"><Input accessibilityLabel="Nhận xét" multiline value={comment} onChangeText={setComment}
        style={{ minHeight: 90, marginBottom: 0, textAlignVertical: 'top' }} /></Field>
      <ErrorText text={error} />
      <FormActions submitLabel="Lưu kết quả" onSubmit={submit} onCancel={nav.goBack} />
    </TeacherPage>
  );
}
