import { StackActions, useNavigation, useRoute, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { showAlert } from '../dialog';
import { deleteFile, MAX_FILE_LABEL, openFile, pickFile } from '../images';
import type { NoteFile } from '../types';
import { Button, Card, Chip, Chips, Empty, ErrorText, Field, FormActions, Icon, IconBadge, IconButton, Input, ListRow, Section, useColors, useS } from '../ui';
import { fileIcon, fmtSize } from '../utils';
import type { TeacherRoutes } from './routes';
import { useTeacher } from './store';
import { gradeOf, type Material } from './types';
import { TeacherPage } from './ui';

const when = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' });

const GRADES = Array.from({ length: 12 }, (_, i) => String(i + 1));
const gradeNum = (g?: string) => (g ? Number(g) : 99);

/** Tab "Giáo án": chia theo khối → lớp */
export function TeacherMaterials() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const classes = useTeacher((state) => state.classes);
  const materials = useTeacher((state) => state.materials) ?? [];
  const [grade, setGrade] = useState<string>('all');
  const [subject, setSubject] = useState<string>('all');
  const [classId, setClassId] = useState<string>('all');
  const [query, setQuery] = useState('');
  const s = useS();
  const c = useColors();
  const q = query.trim().toLowerCase();

  const gradeFor = (m: Material) => m.classId ? gradeOf(classes.find((g) => g.id === m.classId)) : m.grade;
  const subjectFor = (m: Material) => (m.classId ? classes.find((g) => g.id === m.classId)?.subject : m.subject)?.trim() || undefined;
  const subjects = [...new Set(materials.map(subjectFor))].sort((a, b) => (a ?? '~').localeCompare(b ?? '~', 'vi'));
  const grades = [...new Set(materials.map(gradeFor))].sort((a, b) => gradeNum(a) - gradeNum(b));
  const classOptions = classes.filter((g) => (grade === 'all' || gradeOf(g) === grade) && (subject === 'all' || g.subject.trim() === subject) && materials.some((m) => m.classId === g.id));
  const items = materials.filter((m) =>
    (grade === 'all' || gradeFor(m) === (grade === 'none' ? undefined : grade))
    && (subject === 'all' || subjectFor(m) === (subject === 'none' ? undefined : subject))
    && (classId === 'all' || m.classId === classId)
    && (!q || m.title.toLowerCase().includes(q) || m.body.toLowerCase().includes(q)));

  // Nhóm: khối → môn → lớp
  const groups = new Map<string, { sort: [number, string, string]; list: Material[] }>();
  for (const m of items) {
    const g = classes.find((x) => x.id === m.classId);
    const gr = gradeFor(m);
    const sb = subjectFor(m);
    const key = [gr ? `Khối ${gr}` : 'Chưa phân khối', sb ?? 'Chưa phân môn', g && `Lớp ${g.name}`].filter(Boolean).join(' · ');
    const entry = groups.get(key) ?? { sort: [gradeNum(gr), sb ?? '~', g?.name ?? ''] as [number, string, string], list: [] };
    entry.list.push(m);
    groups.set(key, entry);
  }
  const sections = [...groups.entries()].sort(([, a], [, b]) => a.sort[0] - b.sort[0] || a.sort[1].localeCompare(b.sort[1], 'vi') || a.sort[2].localeCompare(b.sort[2], 'vi', { numeric: true }))
    .map(([title, v]) => [title, v.list] as const);

  return (
    <TeacherPage>
      <Button icon="add" title="Thêm giáo án / bài giảng" onPress={() => nav.navigate('TeacherMaterialForm', classId !== 'all' ? { classId } : undefined)} />
      {materials.length > 0 && <Input icon="search-outline" placeholder="Tìm giáo án..." value={query} onChangeText={setQuery} />}
      {grades.length > 0 && (
        <Chips>
          <Chip label="Mọi khối" active={grade === 'all'} onPress={() => { setGrade('all'); setClassId('all'); }} />
          {grades.map((g) => <Chip key={g ?? 'none'} label={g ? `Khối ${g}` : 'Chưa phân khối'} active={grade === (g ?? 'none')} onPress={() => { setGrade(g ?? 'none'); setClassId('all'); }} />)}
        </Chips>
      )}
      {subjects.length > 0 && (
        <Chips>
          <Chip label="Mọi môn" active={subject === 'all'} onPress={() => { setSubject('all'); setClassId('all'); }} />
          {subjects.map((sb) => <Chip key={sb ?? 'none'} label={sb ?? 'Chưa phân môn'} active={subject === (sb ?? 'none')} onPress={() => { setSubject(sb ?? 'none'); setClassId('all'); }} />)}
        </Chips>
      )}
      {classOptions.length > 0 && (
        <Chips>
          <Chip label="Mọi lớp" active={classId === 'all'} onPress={() => setClassId('all')} />
          {classOptions.map((g) => <Chip key={g.id} label={g.name} active={classId === g.id} onPress={() => setClassId(g.id)} />)}
        </Chips>
      )}
      {!materials.length && <Empty icon="document-text-outline" text="Lưu giáo án, bài giảng, đề cương hoặc tệp PDF/Word/slide, sắp xếp theo khối và lớp." />}
      {!!materials.length && !items.length && <Empty icon="search-outline" text="Không có giáo án phù hợp." />}
      {sections.map(([title, list]) => (
        <View key={title}>
          <Section text={`${title} · ${list.length}`} />
          {list.map((m) => {
            const group = classes.find((g) => g.id === m.classId);
            return (
              <Card key={m.id} onPress={() => nav.navigate('TeacherMaterial', { id: m.id })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <IconBadge name="document-text-outline" color={c.primary} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={s.title}>{m.title}</Text>
                    <Text numberOfLines={1} style={s.sub}>
                      {[m.files.length ? `${m.files.length} tệp` : '', when(m.updatedAt)].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  <Icon name="chevron-forward" size={16} color={c.muted} />
                </View>
              </Card>
            );
          })}
        </View>
      ))}
    </TeacherPage>
  );
}

export function TeacherMaterialDetail() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { id } = useRoute<RouteProp<TeacherRoutes, 'TeacherMaterial'>>().params;
  const material = useTeacher((state) => state.materials?.find((m) => m.id === id));
  const group = useTeacher((state) => state.classes.find((g) => g.id === material?.classId));
  const deleteMaterial = useTeacher((state) => state.deleteMaterial);
  const s = useS();
  const c = useColors();
  if (!material) return <TeacherPage><Empty text="Giáo án đã bị xóa." /></TeacherPage>;

  const remove = () => showAlert('Xóa giáo án này?', 'Các tệp đính kèm cũng bị xóa khỏi máy.', [
    { text: 'Hủy', style: 'cancel' },
    { text: 'Xóa', style: 'destructive', onPress: () => { material.files.forEach(deleteFile); deleteMaterial(id); nav.goBack(); } },
  ]);

  return (
    <TeacherPage>
      <Text style={s.h1}>{material.title}</Text>
      <Text style={[s.sub, { marginBottom: 12 }]}>{[(group ? gradeOf(group) : material.grade) && `Khối ${group ? gradeOf(group) : material.grade}`, group ? `Lớp ${group.name}` : 'Không gắn lớp', (group?.subject ?? material.subject)].filter(Boolean).join(' · ')} · Cập nhật {when(material.updatedAt)}</Text>
      {!!material.body && <Card><Text selectable style={{ color: c.text, fontSize: 15, lineHeight: 22 }}>{material.body}</Text></Card>}
      {material.files.length > 0 && (
        <>
          <Section text={`Tệp đính kèm · ${material.files.length}`} />
          {material.files.map((f, i) => (
            <ListRow key={f.id} last={i === material.files.length - 1}
              onPress={() => openFile(f).catch(() => showAlert('Không mở được tệp', 'Máy của bạn chưa hỗ trợ chia sẻ hoặc mở tệp này.'))}>
              <Icon name={fileIcon(f.name, f.mime)} size={24} color={c.primary} />
              <View style={{ flex: 1, minWidth: 0, marginLeft: 14 }}>
                <Text numberOfLines={2} style={s.title}>{f.name}</Text>
                {!!f.size && <Text style={s.sub}>{fmtSize(f.size)}</Text>}
              </View>
              <Icon name="open-outline" size={20} color={c.muted} />
            </ListRow>
          ))}
        </>
      )}
      {!material.body && !material.files.length && <Text style={s.sub}>Giáo án chưa có nội dung.</Text>}
      <View style={{ height: 16 }} />
      <Button icon="create-outline" title="Sửa giáo án" onPress={() => nav.navigate('TeacherMaterialForm', { id })} />
      <Button title="Xóa giáo án" variant="danger" onPress={remove} />
    </TeacherPage>
  );
}

export function TeacherMaterialForm() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const params = useRoute<RouteProp<TeacherRoutes, 'TeacherMaterialForm'>>().params ?? {};
  const { classes, materials, saveMaterial } = useTeacher();
  const old = materials?.find((m) => m.id === params.id);
  const [title, setTitle] = useState(old?.title ?? '');
  const [classId, setClassId] = useState<string | undefined>(old?.classId ?? params.classId);
  const [grade, setGrade] = useState<string | undefined>(old?.grade);
  const [subject, setSubject] = useState(old?.subject ?? '');
  const [body, setBody] = useState(old?.body ?? '');
  const [files, setFiles] = useState<NoteFile[]>(old?.files ?? []);
  const [error, setError] = useState('');
  const added = useRef<NoteFile[]>([]);
  const saved = useRef(false);
  const s = useS();
  const c = useColors();

  // Hủy biểu mẫu: dọn các tệp vừa thêm nhưng chưa lưu
  useEffect(() => () => { if (!saved.current) added.current.forEach(deleteFile); }, []);

  const addFile = async () => {
    try {
      const r = await pickFile();
      if (r.tooBig) return showAlert('Tệp quá lớn', `Chỉ đính kèm được tệp tối đa ${MAX_FILE_LABEL}.`);
      if (r.file) { added.current.push(r.file); setFiles((x) => [...x, r.file!]); }
    } catch {
      showAlert('Không thêm được tệp', 'Vui lòng thử lại.');
    }
  };
  const removeFile = (f: NoteFile) => {
    if (added.current.some((x) => x.id === f.id)) { deleteFile(f); added.current = added.current.filter((x) => x.id !== f.id); }
    setFiles((x) => x.filter((q) => q.id !== f.id));
  };

  const submit = () => {
    if (!title.trim()) return setError('Nhập tên giáo án.');
    // tệp cũ bị gỡ khi sửa: xóa khỏi máy sau khi lưu
    old?.files.filter((f) => !files.some((x) => x.id === f.id)).forEach(deleteFile);
    saved.current = true;
    const mid = saveMaterial({ title: title.trim(), classId, grade: classId ? undefined : grade, subject: classId ? undefined : subject.trim() || undefined, body: body.trim(), files }, params.id);
    if (params.id) nav.goBack();
    else nav.dispatch(StackActions.replace('TeacherMaterial', { id: mid }));
  };

  return (
    <TeacherPage form>
      <Field label="Tên giáo án / bài giảng *"><Input accessibilityLabel="Tên giáo án" placeholder="VD: Bài 5 – Hàm số bậc hai" value={title} onChangeText={setTitle} style={{ marginBottom: 0 }} /></Field>
      {classes.length > 0 && (
        <Field label="Lớp (không bắt buộc)">
          <Chips>
            <Chip label="Không gắn lớp" active={!classId} onPress={() => setClassId(undefined)} />
            {classes.map((g) => <Chip key={g.id} label={`${g.name} · ${g.subject}`} active={classId === g.id} onPress={() => setClassId(g.id)} />)}
          </Chips>
        </Field>
      )}
      {!classId && (
        <Field label="Khối (không bắt buộc)">
          <Chips>
            <Chip label="Chung" active={!grade} onPress={() => setGrade(undefined)} />
            {GRADES.map((g) => <Chip key={g} label={g} active={grade === g} onPress={() => setGrade(g)} />)}
          </Chips>
        </Field>
      )}
      {!classId && (
        <Field label="Môn (không bắt buộc)">
          <Input accessibilityLabel="Môn" placeholder="VD: Toán" value={subject} onChangeText={setSubject} style={{ marginBottom: 6 }} />
          {[...new Set(classes.map((g) => g.subject.trim()))].length > 0 && (
            <Chips>{[...new Set(classes.map((g) => g.subject.trim()))].map((sb) => <Chip key={sb} label={sb} active={subject.trim() === sb} onPress={() => setSubject(sb)} />)}</Chips>
          )}
        </Field>
      )}
      <Field label="Nội dung">
        <Input accessibilityLabel="Nội dung giáo án" placeholder="Mục tiêu, các bước lên lớp, câu hỏi, bài tập về nhà..." multiline value={body} onChangeText={setBody}
          style={{ minHeight: 180, marginBottom: 0, textAlignVertical: 'top' }} />
      </Field>
      <Field label={`Tệp đính kèm${files.length ? ` · ${files.length}` : ''}`}>
        {files.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border }}>
            <Icon name={fileIcon(f.name, f.mime)} size={22} color={c.primary} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={s.title}>{f.name}</Text>
              {!!f.size && <Text style={s.sub}>{fmtSize(f.size)}</Text>}
            </View>
            <IconButton name="close" color={c.muted} accessibilityLabel="Gỡ tệp" onPress={() => removeFile(f)} />
          </View>
        ))}
        <View style={{ height: 8 }} />
        <Button icon="document-attach-outline" title="Chọn tệp (PDF, Word, slide...)" variant="secondary" onPress={addFile} />
        <Text style={s.sub}>Mỗi tệp tối đa {MAX_FILE_LABEL}. Tệp được lưu trên thiết bị này.</Text>
      </Field>
      <ErrorText text={error} />
      <FormActions submitLabel={params.id ? 'Lưu thay đổi' : 'Lưu giáo án'} onSubmit={submit} onCancel={nav.goBack} />
    </TeacherPage>
  );
}
