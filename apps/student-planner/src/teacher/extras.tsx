import { useNavigation, useRoute, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { showAlert } from '../dialog';
import { Button, Chip, IconButton, Chips, Empty, ErrorText, Field, FormActions, Icon, IconBadge, Input, ListRow, Pill, Section, useColors, useS } from '../ui';
import { dayKey } from '../utils';
import { longDay } from './lessons';
import { exportGradebook } from './report';
import type { TeacherRoutes } from './routes';
import { useScopedTeacher, useTeacher } from './store';
import { averageOf, EVENT_KINDS, type EventKind, type GradeEntry } from './types';
import { DayField, TeacherPage, TimeFields } from './ui';

// ───────────── Hồ sơ giáo viên ─────────────
export function TeacherProfileForm() {
  const nav = useNavigation();
  const { profile, setProfile } = useTeacher();
  const [name, setName] = useState(profile?.name ?? '');
  const [school, setSchool] = useState(profile?.school ?? '');
  const [department, setDepartment] = useState(profile?.department ?? '');
  return (
    <TeacherPage form>
      <Field label="Họ và tên"><Input accessibilityLabel="Họ và tên" placeholder="VD: Nguyễn Văn A" value={name} onChangeText={setName} style={{ marginBottom: 0 }} /></Field>
      <Field label="Trường"><Input accessibilityLabel="Trường" placeholder="VD: THPT Nguyễn Huệ" value={school} onChangeText={setSchool} style={{ marginBottom: 0 }} /></Field>
      <Field label="Tổ / Bộ môn"><Input accessibilityLabel="Tổ bộ môn" placeholder="VD: Tổ Toán – Tin" value={department} onChangeText={setDepartment} style={{ marginBottom: 0 }} /></Field>
      <Text style={[useS().sub, { marginBottom: 12 }]}>Thông tin này hiện ở trang Hôm nay và ở đầu các tệp CSV xuất ra.</Text>
      <FormActions submitLabel="Lưu hồ sơ" onSubmit={() => { setProfile({ name: name.trim(), school: school.trim(), department: department.trim() }); nav.goBack(); }} onCancel={nav.goBack} />
    </TeacherPage>
  );
}

// ───────────── Sổ điểm ─────────────
const parse = (v: string) => { const n = Number(v.trim().replace(',', '.')); return v.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 10 ? n : undefined; };
const show = (n?: number) => (n === undefined ? '' : String(n).replace('.', ','));

function GradeRow({ classId, learnerId, name }: { classId: string; learnerId: string; name: string }) {
  const entry = useTeacher((state) => state.grades?.[classId]?.[learnerId]);
  const setGrade = useTeacher((state) => state.setGrade);
  const [reg, setReg] = useState(entry?.regular.map(show).join('  ') ?? '');
  const [mid, setMid] = useState(show(entry?.mid));
  const [fin, setFin] = useState(show(entry?.final));
  const s = useS();
  const c = useColors();
  const commit = (r = reg, m = mid, f = fin) => {
    const next: GradeEntry = {
      regular: r.split(/[\s;]+/).map(parse).filter((n): n is number => n !== undefined),
      mid: parse(m), final: parse(f),
    };
    setGrade(classId, learnerId, next);
  };
  const avg = averageOf(entry);
  const box = { marginBottom: 0, paddingVertical: 8, textAlign: 'center' as const };
  const label = { color: c.muted, fontSize: 11, fontWeight: '700' as const, marginBottom: 4 };
  return (
    <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <Text numberOfLines={1} style={[s.title, { flex: 1 }]}>{name}</Text>
        <Pill text={avg === undefined ? 'Chưa có điểm' : `TB ${show(avg)}`} color={avg === undefined ? c.muted : avg >= 8 ? c.success : avg >= 5 ? c.primary : c.danger} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 2, minWidth: 0 }}>
          <Text style={label}>Thường xuyên</Text>
          <Input accessibilityLabel={`Điểm thường xuyên ${name}`} placeholder="8 9 7,5" value={reg} onChangeText={setReg} onEndEditing={() => commit()} style={box} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={label}>Giữa kỳ</Text>
          <Input accessibilityLabel={`Điểm giữa kỳ ${name}`} placeholder="—" value={mid} onChangeText={setMid} onEndEditing={() => commit()} style={box} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={label}>Cuối kỳ</Text>
          <Input accessibilityLabel={`Điểm cuối kỳ ${name}`} placeholder="—" value={fin} onChangeText={setFin} onEndEditing={() => commit()} style={box} />
        </View>
      </View>
    </View>
  );
}

export function TeacherGradebook() {
  const { id } = useRoute<RouteProp<TeacherRoutes, 'TeacherGradebook'>>().params;
  const group = useTeacher((state) => state.classes.find((g) => g.id === id));
  const sheet = useTeacher((state) => state.grades?.[id]);
  const s = useS();
  if (!group) return <TeacherPage><Empty text="Không tìm thấy lớp." /></TeacherPage>;
  const learners = group.learners.filter((l) => !l.inactive);
  const avgs = learners.map((l) => averageOf(sheet?.[l.id])).filter((n): n is number => n !== undefined);
  const classAvg = avgs.length ? Math.round((avgs.reduce((a, b) => a + b, 0) / avgs.length) * 10) / 10 : undefined;
  return (
    <TeacherPage>
      <Text style={s.h1}>Sổ điểm · {group.name}</Text>
      <Text style={[s.sub, { marginBottom: 10 }]}>{group.subject} · {learners.length} học sinh{classAvg !== undefined ? ` · TB lớp ${show(classAvg)}` : ''}</Text>
      <Text style={[s.sub, { marginBottom: 6 }]}>Thang 10. Điểm trung bình = (tổng điểm thường xuyên + 2 × giữa kỳ + 3 × cuối kỳ) / tổng hệ số, tính trên các cột đã nhập. Nhập nhiều điểm thường xuyên trong một ô, cách nhau bằng dấu cách (VD: 8 9 7,5). Điểm tự lưu khi rời ô nhập.</Text>
      <Button icon="download-outline" title="Xuất sổ điểm CSV" variant="secondary"
        onPress={() => exportGradebook(group, sheet).catch(() => showAlert('Không xuất được sổ điểm', 'Kiểm tra khả năng chia sẻ tệp của thiết bị và thử lại.'))} />
      {!learners.length && <Empty icon="people-outline" text="Thêm học sinh vào lớp để nhập điểm." />}
      {learners.map((l) => <GradeRow key={l.id} classId={id} learnerId={l.id} name={l.name} />)}
    </TeacherPage>
  );
}

// ───────────── Lịch công tác (coi thi, họp, sinh hoạt chuyên môn) ─────────────
export function TeacherEvents() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { events } = useScopedTeacher();
  const s = useS();
  const c = useColors();
  const today = dayKey();
  const sorted = [...events].sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
  const upcoming = sorted.filter((e) => e.day >= today);
  const past = sorted.filter((e) => e.day < today).reverse().slice(0, 10);
  const row = (e: typeof events[number], last: boolean) => (
    <ListRow key={e.id} last={last} onPress={() => nav.navigate('TeacherEventForm', { id: e.id })}>
      <IconBadge name={EVENT_KINDS[e.kind].icon} color={c.primary} />
      <View style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
        <Text numberOfLines={1} style={s.title}>{e.title}</Text>
        <Text numberOfLines={1} style={s.sub}>{[longDay(e.day), `${e.start}–${e.end}`, e.room && `Phòng ${e.room}`].filter(Boolean).join(' · ')}</Text>
      </View>
      {e.remind && <Icon name="notifications-outline" size={16} color={c.muted} />}
    </ListRow>
  );
  return (
    <TeacherPage>
      <Button icon="add" title="Thêm lịch công tác" onPress={() => nav.navigate('TeacherEventForm')} />
      {!events.length && <Empty icon="flag-outline" text="Ghi lịch coi thi, họp, sinh hoạt chuyên môn và nhận nhắc trước giờ." />}
      {upcoming.length > 0 && <><Section text={`Sắp tới · ${upcoming.length}`} />{upcoming.map((e, i) => row(e, i === upcoming.length - 1))}</>}
      {past.length > 0 && <><Section text="Đã qua" />{past.map((e, i) => row(e, i === past.length - 1))}</>}
    </TeacherPage>
  );
}

export function TeacherEventForm() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { id } = useRoute<RouteProp<TeacherRoutes, 'TeacherEventForm'>>().params ?? {};
  const { events, saveEvent, deleteEvent } = useTeacher();
  const old = events?.find((e) => e.id === id);
  const [kind, setKind] = useState<EventKind>(old?.kind ?? 'invigilate');
  const [title, setTitle] = useState(old?.title ?? '');
  const [day, setDay] = useState(old?.day ?? dayKey());
  const [start, setStart] = useState(old?.start ?? '07:30');
  const [end, setEnd] = useState(old?.end ?? '09:00');
  const [room, setRoom] = useState(old?.room ?? '');
  const [note, setNote] = useState(old?.note ?? '');
  const [remind, setRemind] = useState(old?.remind ?? true);
  const [error, setError] = useState('');
  const c = useColors();

  const submit = () => {
    if (end <= start) return setError('Giờ kết thúc phải sau giờ bắt đầu.');
    saveEvent({ kind, title: title.trim() || EVENT_KINDS[kind].label, day, start, end, room: room.trim(), note: note.trim(), remind }, id);
    nav.goBack();
  };
  const remove = () => showAlert('Xóa lịch công tác này?', undefined, [
    { text: 'Hủy', style: 'cancel' }, { text: 'Xóa', style: 'destructive', onPress: () => { deleteEvent(id!); nav.goBack(); } },
  ]);

  return (
    <TeacherPage form>
      <Field label="Loại công việc">
        <Chips>{(Object.keys(EVENT_KINDS) as EventKind[]).map((k) => <Chip key={k} label={EVENT_KINDS[k].label} icon={EVENT_KINDS[k].icon} active={kind === k} onPress={() => setKind(k)} />)}</Chips>
      </Field>
      <Field label="Nội dung"><Input accessibilityLabel="Nội dung" placeholder={kind === 'invigilate' ? 'VD: Coi thi giữa kỳ môn Toán khối 11' : EVENT_KINDS[kind].label} value={title} onChangeText={setTitle} style={{ marginBottom: 0 }} /></Field>
      <DayField label="Ngày" value={day} onChange={(d) => setDay(dayKey(d))} />
      <View style={{ height: 12 }} />
      <TimeFields start={start} end={end} setStart={setStart} setEnd={setEnd} />
      <View style={{ height: 12 }} />
      <Field label="Phòng / địa điểm"><Input accessibilityLabel="Phòng" placeholder="VD: Phòng 204" value={room} onChangeText={setRoom} style={{ marginBottom: 0 }} /></Field>
      <Field label="Ghi chú"><Input accessibilityLabel="Ghi chú" placeholder="Nhiệm vụ, giám thị cùng phòng, tài liệu mang theo..." multiline value={note} onChangeText={setNote} style={{ minHeight: 80, marginBottom: 0, textAlignVertical: 'top' }} /></Field>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <Text style={{ flex: 1, color: c.text, fontWeight: '600' }}>Nhắc trước 1 giờ (trên Android/iOS)</Text>
        <Switch accessibilityLabel="Nhắc trước 1 giờ" value={remind} onValueChange={setRemind} trackColor={{ true: c.primary, false: c.chip }} />
      </View>
      <ErrorText text={error} />
      <FormActions submitLabel={id ? 'Lưu thay đổi' : 'Thêm lịch công tác'} onSubmit={submit} onCancel={nav.goBack} />
      {id && <Button title="Xóa lịch công tác" variant="danger" onPress={remove} />}
    </TeacherPage>
  );
}

// ───────────── Học kỳ ─────────────
export function TeacherSemesters() {
  const { semesters, currentSemesterId, classes, materials, events, setSemester, addSemester, renameSemester, archiveSemester } = useTeacher();
  const [name, setName] = useState('');
  const [copy, setCopy] = useState(true);
  const [editing, setEditing] = useState<string>();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const s = useS();
  const c = useColors();
  const nav = useNavigation();
  const cur = currentSemesterId;
  const count = (list: { semesterId?: string }[], id: string) => list.filter((x) => (x.semesterId ?? cur) === id).length;
  const sorted = [...semesters].sort((a, b) => Number(!!a.archived) - Number(!!b.archived));

  const add = () => {
    if (!name.trim()) return setError('Nhập tên học kỳ, ví dụ HK2 2026–2027.');
    addSemester(name, copy);
    setName(''); setError('');
    nav.goBack();
  };

  return (
    <TeacherPage>
      <Text style={[s.sub, { marginBottom: 8 }]}>Lớp, giáo án và lịch công tác thuộc từng học kỳ. Lịch dạy, sổ dạy, điểm danh, sổ điểm và bài chấm đi theo lớp. Chọn học kỳ để xem và làm việc trong học kỳ đó.</Text>
      {sorted.map((x, i) => {
        const on = x.id === cur;
        return (
          <View key={x.id}>
            <ListRow last={i === sorted.length - 1 && editing !== x.id} onPress={() => !on && setSemester(x.id)}>
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: on ? c.primary : c.border, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
                {on && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.primary }} />}
              </View>
              <View style={{ flex: 1, minWidth: 0, opacity: x.archived ? 0.6 : 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Text style={s.title}>{x.name}</Text>
                  {on && <Pill text="Đang dùng" color={c.primary} />}
                  {x.archived && <Pill text="Đã lưu trữ" color={c.muted} icon="archive-outline" />}
                </View>
                <Text style={s.sub}>{count(classes, x.id)} lớp · {count(materials ?? [], x.id)} giáo án · {count(events ?? [], x.id)} lịch công tác</Text>
              </View>
              <IconButton name="create-outline" accessibilityLabel={`Sửa ${x.name}`} onPress={() => { setEditing(editing === x.id ? undefined : x.id); setDraft(x.name); }} />
            </ListRow>
            {editing === x.id && (
              <View style={{ paddingBottom: 10 }}>
                <Input accessibilityLabel="Tên học kỳ" value={draft} onChangeText={setDraft} style={{ marginBottom: 8 }} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}><Button title="Lưu tên" onPress={() => { if (draft.trim()) renameSemester(x.id, draft.trim()); setEditing(undefined); }} /></View>
                  <View style={{ flex: 1 }}><Button variant="secondary" icon="archive-outline" title={x.archived ? 'Bỏ lưu trữ' : 'Lưu trữ'}
                    onPress={() => { archiveSemester(x.id, !x.archived); setEditing(undefined); }} /></View>
                </View>
              </View>
            )}
          </View>
        );
      })}
      <Section text="Thêm học kỳ mới" />
      <Input accessibilityLabel="Tên học kỳ mới" placeholder="VD: HK2 2026–2027" value={name} onChangeText={setName} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontWeight: '600' }}>Chuyển lớp và học sinh sang học kỳ mới</Text>
          <Text style={s.sub}>Sao chép danh sách lớp và học sinh đang học; lịch dạy, điểm và giáo án bắt đầu trống.</Text>
        </View>
        <Switch accessibilityLabel="Chuyển lớp sang học kỳ mới" value={copy} onValueChange={setCopy} trackColor={{ true: c.primary, false: c.chip }} />
      </View>
      <ErrorText text={error} />
      <Button icon="add" title="Tạo và chuyển sang học kỳ mới" onPress={add} />
    </TeacherPage>
  );
}
