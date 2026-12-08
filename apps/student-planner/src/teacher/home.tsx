import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Empty, Icon, IconBadge, IconButton, ListRow, Pill, Section, useColors, useS } from '../ui';
import type { IconName } from '../types';
import { dayKey, DAYS, weekStart } from '../utils';
import { addDays, dateForDay, lessonKey, lessonsOn, longDay, shortDay, startsAt } from './lessons';
import type { TeacherRoutes } from './routes';
import { remainingToGrade, useScopedTeacher, useTeacher } from './store';
import type { Lesson } from './types';
import { TeacherMaterials } from './materials';
import { TeacherPage } from './ui';

const Tabs = createBottomTabNavigator();

function LessonRow({ lesson, last, status }: { lesson: Lesson; last?: boolean; status?: string }) {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const group = useTeacher((state) => state.classes.find((item) => item.id === lesson.classId));
  const hasLog = useTeacher((state) => !!state.logs[lessonKey(lesson)]);
  const s = useS();
  const c = useColors();
  if (!group) return null;
  return (
    <ListRow last={last} onPress={() => nav.navigate('TeacherLesson', { planId: lesson.planId, originalDay: lesson.originalDay })}>
      <View style={{ width: 58 }}>
        <Text style={{ color: c.text, fontWeight: '700' }}>{lesson.start}</Text>
        <Text style={s.sub}>{lesson.end}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.title}>{group.subject} · {group.name}</Text>
        <Text style={s.sub}>{[lesson.room ? `Phòng ${lesson.room}` : 'Chưa đặt phòng', status, hasLog && 'Đã ghi sổ'].filter(Boolean).join(' · ')}</Text>
      </View>
      <Icon name="chevron-forward" size={16} color={c.muted} />
    </ListRow>
  );
}

function TeacherToday() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { classes, plans, tasks, materials, events, semester } = useScopedTeacher();
  const profile = useTeacher((state) => state.profile);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const c = useColors();
  const s = useS();
  const today = dayKey(now);
  const lessons = lessonsOn(plans, today);
  const current = lessons.find((lesson) => startsAt(lesson) <= now && startsAt({ ...lesson, start: lesson.end }) > now);
  const next = lessons.find((lesson) => startsAt(lesson) > now);
  const pending = tasks.reduce((count, task) => count + remainingToGrade(task, classes.find((item) => item.id === task.classId)), 0);
  const newLesson = () => nav.navigate('TeacherLessonForm', { day: today });
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const on = c.onPrimary;
  const hour = now.getHours();
  const nowMin = hour * 60 + now.getMinutes();
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${Math.max(m, 1)} phút`);
  const focus = current ?? next;
  const focusGroup = focus && classes.find((item) => item.id === focus.classId);
  const students = classes.reduce((n, g) => n + g.learners.filter((l) => !l.inactive).length, 0);
  const overdue = tasks.filter((task) => task.due < today && remainingToGrade(task, classes.find((item) => item.id === task.classId)) > 0).length;
  const stats = [
    { value: String(lessons.length), label: 'Tiết hôm nay', color: undefined as string | undefined },
    { value: String(pending), label: 'Cần chấm', color: overdue ? c.danger : undefined },
    { value: String(students), label: 'Học sinh', color: undefined },
  ];

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 100 }}>
      {focused && <StatusBar style={c.dark ? 'dark' : 'light'} />}
      <View style={{ backgroundColor: c.primary, paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 58, paddingVertical: 8, borderRadius: 12, alignItems: 'center', backgroundColor: on + '26' }}>
            <Text style={{ color: on, fontSize: 24, fontWeight: '800', lineHeight: 28 }}>{now.getDate()}</Text>
            <Text style={{ color: on, opacity: 0.85, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 }}>THG {now.getMonth() + 1}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Pressable onPress={() => nav.navigate('TeacherSemesters')} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text numberOfLines={1} style={{ color: on, opacity: 0.85, fontSize: 11, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', flexShrink: 1 }}>
                {now.toLocaleDateString('vi-VN', { weekday: 'long' })} · {semester?.name}
              </Text>
              <Icon name="chevron-forward" size={12} color={on} />
            </Pressable>
            <Text style={{ color: on, fontSize: 22, fontWeight: '800', letterSpacing: -0.5, marginTop: 4 }}>
              {hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'}
            </Text>
          </View>
          <IconButton name="settings-outline" size={22} color={on} accessibilityLabel="Cài đặt" onPress={() => nav.navigate('Cài đặt')} />
        </View>

        <Pressable onPress={() => nav.navigate('TeacherProfile')} hitSlop={6} style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {profile?.name || profile?.school ? (
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              {!!profile.name && <Text numberOfLines={1} style={{ color: on, fontSize: 14, fontWeight: '800' }}>{profile.name}</Text>}
              <Text numberOfLines={2} style={{ color: on, opacity: 0.9, fontSize: 13, fontWeight: '600' }}>{[profile.school, profile.department].filter(Boolean).join(' · ')}</Text>
            </View>
          ) : (
            <>
              <Icon name="person-add-outline" size={15} color={on} />
              <Text style={{ color: on, fontSize: 13, fontWeight: '700', flex: 1 }}>Thêm tên, trường và tổ bộ môn của bạn</Text>
              <Icon name="chevron-forward" size={14} color={on} />
            </>
          )}
        </Pressable>

        <Pressable onPress={() => focus ? nav.navigate('TeacherLesson', { planId: focus.planId, originalDay: focus.originalDay }) : classes.length ? newLesson() : nav.navigate('TeacherClassForm')}
          style={{ backgroundColor: c.card, borderRadius: 12, padding: 14, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {focus && focusGroup ? (
            <>
              <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: c.primary }} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={[s.kicker, { color: c.primary }]}>{current ? 'Đang dạy' : 'Tiết tiếp theo'}</Text>
                  <Pill text={current ? `Còn ${dur(toMin(focus.end) - nowMin)}` : `Sau ${dur(toMin(focus.start) - nowMin)}`} color={current ? c.success : c.primary} />
                </View>
                <Text numberOfLines={1} style={{ fontSize: 18, fontWeight: '800', letterSpacing: -0.3, color: c.text, marginTop: 2 }}>{focusGroup.subject} · {focusGroup.name}</Text>
                <Text numberOfLines={1} style={{ color: c.muted, fontSize: 13, marginTop: 2 }}>{focus.start} – {focus.end} · {focus.room ? `Phòng ${focus.room}` : 'Chưa đặt phòng'}</Text>
              </View>
              <Icon name="chevron-forward" size={18} color={c.muted} />
            </>
          ) : (
            <>
              <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={lessons.length ? 'checkmark-done-outline' : classes.length ? 'cafe-outline' : 'add'} size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: c.text }}>
                  {!classes.length ? 'Thêm lớp dạy đầu tiên' : lessons.length ? 'Đã hết tiết hôm nay' : 'Hôm nay không có tiết dạy'}
                </Text>
                <Text style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>
                  {!classes.length ? 'Để xếp lịch, điểm danh và ghi sổ.' : 'Bấm để thêm tiết dạy.'}
                </Text>
              </View>
            </>
          )}
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 16, width: '100%', maxWidth: 740, alignSelf: 'center' }}>
        <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: 12, overflow: 'hidden', backgroundColor: c.card, flexDirection: 'row', marginBottom: 6 }}>
          {stats.map((x, i) => (
            <View key={x.label} style={{ flex: 1, height: 62, alignItems: 'center', justifyContent: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: c.border }}>
              <Text numberOfLines={1} style={{ fontSize: 24, fontWeight: '800', letterSpacing: -0.5, color: x.color ?? c.text }}>{x.value}</Text>
              <Text numberOfLines={1} style={[s.sub, { marginTop: 0 }]}>{x.label}</Text>
            </View>
          ))}
        </View>

        <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: 12, overflow: 'hidden', backgroundColor: c.card, flexDirection: 'row', marginBottom: 6 }}>
          {([
            { icon: 'add-circle-outline', label: 'Tiết dạy', go: () => classes.length ? newLesson() : nav.navigate('TeacherClassForm') },
            { icon: 'document-text-outline', label: 'Giáo án', go: () => nav.navigate('TeacherMaterialForm') },
            { icon: 'clipboard-outline', label: 'Bài chấm', go: () => classes.length ? nav.navigate('TeacherTaskForm') : nav.navigate('TeacherClassForm') },
          ] as { icon: IconName; label: string; go: () => void }[]).map((x, i) => (
            <Pressable key={x.label} onPress={x.go} style={{ flex: 1, height: 62, alignItems: 'center', justifyContent: 'center', gap: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.border }}>
              <Icon name={x.icon} size={22} color={c.primary} />
              <Text numberOfLines={1} style={{ color: c.text, fontSize: 13, fontWeight: '700' }}>+ {x.label}</Text>
            </Pressable>
          ))}
        </View>

        <ListRow onPress={() => nav.navigate('TeacherEvents')}>
          <Icon name="flag-outline" size={20} color={c.primary} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.title}>Lịch công tác</Text>
            <Text numberOfLines={1} style={s.sub}>{(() => {
              const e = events.filter((x) => x.day >= today).sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start))[0];
              return e ? `${e.title} · ${shortDay(e.day)} ${e.start}` : 'Coi thi, họp, sinh hoạt chuyên môn';
            })()}</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={c.muted} />
        </ListRow>

        <ListRow onPress={() => classes.length === 1 ? nav.navigate('TeacherGradebook', { id: classes[0].id }) : classes.length ? nav.navigate('Lớp dạy' as never) : nav.navigate('TeacherClassForm')}>
          <Icon name="ribbon-outline" size={20} color={c.primary} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.title}>Sổ điểm</Text>
            <Text numberOfLines={1} style={s.sub}>{classes.length ? 'Điểm thường xuyên, giữa kỳ, cuối kỳ từng lớp' : 'Thêm lớp để bắt đầu nhập điểm'}</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={c.muted} />
        </ListRow>

        {classes.length === 0 ? (
          <>
            <Section text="Bắt đầu nhanh" />
            {[
              { done: classes.length > 0, icon: 'people-outline', title: 'Thêm lớp dạy', sub: 'Tên lớp, môn, khối và danh sách học sinh', go: () => nav.navigate('TeacherClassForm') },
              { done: plans.length > 0, icon: 'calendar-outline', title: 'Xếp lịch dạy', sub: 'Tiết dạy lặp hàng tuần, báo trùng giờ', go: () => nav.navigate('TeacherClassForm') },
              { done: materials.length > 0, icon: 'document-text-outline', title: 'Lưu giáo án', sub: 'Soạn nội dung hoặc đính kèm PDF, Word, slide', go: () => nav.navigate('TeacherMaterialForm') },
              { done: tasks.length > 0, icon: 'clipboard-outline', title: 'Theo dõi bài nộp', sub: 'Ghi nhận bài đã nộp và chấm điểm', go: () => nav.navigate('TeacherClassForm') },
            ].map((step, i, arr) => (
              <ListRow key={step.title} last={i === arr.length - 1} onPress={step.go}>
                <IconBadge name={step.icon as IconName} color={c.primary} />
                <View style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
                  <Text style={s.title}>{i + 1}. {step.title}</Text>
                  <Text style={s.sub}>{step.sub}</Text>
                </View>
                <Icon name="chevron-forward" size={16} color={c.muted} />
              </ListRow>
            ))}
          </>
        ) : (
          <>
            <Section text="Tiết dạy hôm nay" />
            {lessons.length > 0 ? lessons.map((lesson, index) => (
              <LessonRow key={lessonKey(lesson)} lesson={lesson} last={index === lessons.length - 1}
                status={lesson === current ? 'Đang dạy' : lesson === next ? 'Tiết tiếp theo' : undefined} />
            )) : <Empty icon="calendar-outline" text="Hôm nay chưa có tiết nào trong lịch." action={{ label: 'Thêm tiết dạy', onPress: newLesson }} />}
            {(() => {
              const tomorrow = addDays(today, 1);
              const list = lessonsOn(plans, tomorrow);
              return list.length ? (
                <>
                  <Section text={`Ngày mai · ${list.length} tiết`} />
                  {list.map((lesson, index) => <LessonRow key={lessonKey(lesson)} lesson={lesson} last={index === list.length - 1} />)}
                </>
              ) : null;
            })()}
          </>
        )}
        {pending > 0 ? (
          <>
            <Section text="Cần chấm" />
            {tasks.filter((task) => remainingToGrade(task, classes.find((item) => item.id === task.classId)) > 0).map((task, i, arr) => (
              <ListRow key={task.id} last={i === arr.length - 1} onPress={() => nav.navigate('TeacherTask', { id: task.id })}>
                <View style={{ flex: 1 }}><Text style={s.title}>{task.title}</Text><Text style={s.sub}>{classes.find((item) => item.id === task.classId)?.name} · Hạn {shortDay(task.due)}</Text></View>
                {task.due < today && <Pill color={c.danger} text="Quá hạn" />}
                <Icon name="chevron-forward" size={16} color={c.muted} />
              </ListRow>
            ))}
          </>
        ) : null}
        {materials.length > 0 && (
          <>
            <Section text="Giáo án gần đây" />
            {materials.slice(0, 3).map((m, i, arr) => {
              const group = classes.find((item) => item.id === m.classId);
              return (
                <ListRow key={m.id} last={i === arr.length - 1} onPress={() => nav.navigate('TeacherMaterial', { id: m.id })}>
                  <Icon name="document-text-outline" size={20} color={c.primary} />
                  <View style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
                    <Text numberOfLines={1} style={s.title}>{m.title}</Text>
                    <Text numberOfLines={1} style={s.sub}>{[group ? `Lớp ${group.name}` : 'Không gắn lớp', m.files.length ? `${m.files.length} tệp` : ''].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Icon name="chevron-forward" size={16} color={c.muted} />
                </ListRow>
              );
            })}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function TeacherSchedule() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { plans, classes } = useScopedTeacher();
  const [day, setDay] = useState(dayKey);
  const c = useColors();
  const s = useS();
  const monday = dayKey(weekStart(dateForDay(day)));
  const lessons = lessonsOn(plans, day);

  return (
    <TeacherPage>
      <View style={[s.row, { marginBottom: 8 }]}>
        <IconButton name="chevron-back" accessibilityLabel="Tuần trước" onPress={() => setDay(addDays(day, -7))} />
        <Text style={s.title}>{shortDay(monday)} – {shortDay(addDays(monday, 6))}</Text>
        <IconButton name="chevron-forward" accessibilityLabel="Tuần sau" onPress={() => setDay(addDays(day, 7))} />
      </View>
      <View style={{ flexDirection: 'row', gap: 3, marginBottom: 16 }}>
        {DAYS.map((item, index) => {
          const date = addDays(monday, index);
          const selected = date === day;
          return (
            <Pressable key={date} accessibilityRole="button" accessibilityLabel={longDay(date)} accessibilityState={{ selected }} onPress={() => setDay(date)}
              style={{ flex: 1, minWidth: 0, paddingVertical: 8, alignItems: 'center', borderRadius: 8, backgroundColor: selected ? c.primary : c.chip }}>
              <Text style={{ color: selected ? c.onPrimary : c.muted, fontSize: 12 }}>{item.label}</Text>
              <Text style={{ color: selected ? c.onPrimary : c.text, fontWeight: '700' }}>{dateForDay(date).getDate()}</Text>
            </Pressable>
          );
        })}
      </View>
      <Button icon="add" title={classes.length ? 'Thêm tiết dạy' : 'Thêm lớp dạy'} onPress={() => classes.length
        ? nav.navigate('TeacherLessonForm', { day }) : nav.navigate('TeacherClassForm')} />
      <Section text={longDay(day)} />
      {lessons.length
        ? <Card>{lessons.map((lesson, index) => <LessonRow key={lessonKey(lesson)} lesson={lesson} last={index === lessons.length - 1} />)}</Card>
        : <Empty icon="calendar-outline" text="Chưa xếp tiết dạy cho ngày này." />}
    </TeacherPage>
  );
}

function TeacherClasses() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { classes } = useScopedTeacher();
  const s = useS();
  const c = useColors();
  return (
    <TeacherPage>
      <Button icon="add" title="Thêm lớp dạy" onPress={() => nav.navigate('TeacherClassForm')} />
      {!classes.length && <Empty icon="people-outline" text="Chưa có lớp dạy." />}
      {classes.map((group) => (
        <Card key={group.id} onPress={() => nav.navigate('TeacherClass', { id: group.id })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <IconBadge name="people-outline" color={c.primary} />
            <View style={{ flex: 1 }}><Text style={s.title}>{group.name}</Text><Text style={s.sub}>{group.subject} · {group.learners.filter((learner) => !learner.inactive).length} học sinh</Text></View>
            <Icon name="chevron-forward" size={16} color={c.muted} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Sổ điểm ${group.name}`} onPress={() => nav.navigate('TeacherGradebook', { id: group.id })}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: c.border }}>
              <Icon name="ribbon-outline" size={16} color={c.primary} /><Text style={{ color: c.text, fontWeight: '700', fontSize: 13 }}>Sổ điểm</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Giáo án ${group.name}`} onPress={() => nav.navigate('TeacherMaterialForm', { classId: group.id })}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: c.border }}>
              <Icon name="document-text-outline" size={16} color={c.primary} /><Text style={{ color: c.text, fontWeight: '700', fontSize: 13 }}>+ Giáo án</Text>
            </Pressable>
          </View>
        </Card>
      ))}
    </TeacherPage>
  );
}

function TeacherTasks() {
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  const { tasks, classes } = useScopedTeacher();
  const [pendingOnly, setPendingOnly] = useState(false);
  const s = useS();
  const c = useColors();
  const ordered = [...tasks].sort((a, b) => a.due.localeCompare(b.due));
  const items = pendingOnly ? ordered.filter((task) => remainingToGrade(task, classes.find((group) => group.id === task.classId))) : ordered;
  return (
    <TeacherPage>
      <Button icon="add" title={classes.length ? 'Thêm bài cần theo dõi' : 'Thêm lớp dạy'} onPress={() => classes.length
        ? nav.navigate('TeacherTaskForm') : nav.navigate('TeacherClassForm')} />
      {!!tasks.length && <Button variant="secondary" title={pendingOnly ? 'Xem tất cả bài' : 'Lọc bài đã nộp cần chấm'} onPress={() => setPendingOnly(!pendingOnly)} />}
      {!items.length && <Empty icon="clipboard-outline" text={pendingOnly ? 'Không có bài đã nộp chờ chấm.' : 'Chưa có bài cần theo dõi.'} />}
      {items.map((task) => {
        const group = classes.find((item) => item.id === task.classId);
        const pending = remainingToGrade(task, group);
        return (
          <Card key={task.id} onPress={() => nav.navigate('TeacherTask', { id: task.id })}>
            <Text style={s.title}>{task.title}</Text>
            <Text style={s.sub}>{group?.name} · Hạn {shortDay(task.due)}{pending ? ` · ${pending} bài chờ chấm` : ''}</Text>
            {task.due < dayKey() && !!pending && <Pill color={c.warning} text="Đã qua hạn nộp" />}
          </Card>
        );
      })}
    </TeacherPage>
  );
}

function tabIcon(name: IconName) {
  return function TeacherTabIcon({ color }: { color: string }) {
    return <Icon name={name} size={21} color={color} />;
  };
}

export function TeacherTabs() {
  const c = useColors();
  const nav = useNavigation<NavigationProp<TeacherRoutes>>();
  return (
    <Tabs.Navigator screenOptions={{
      headerShadowVisible: false, headerTitleAlign: 'left', headerTitleStyle: { fontWeight: '800', fontSize: 26, letterSpacing: -0.7, color: c.text },
      headerStyle: { backgroundColor: c.bg, ...(Platform.OS === 'web' ? { height: 52 } : {}) },
      tabBarActiveTintColor: c.primary, tabBarInactiveTintColor: c.muted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      tabBarStyle: { backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.border, height: Platform.OS === 'web' ? 70 : 62, paddingTop: 6, paddingBottom: Platform.OS === 'web' ? 14 : 8, elevation: 0 },
      headerRight: () => (
        <Pressable accessibilityRole="button" accessibilityLabel="Cài đặt" onPress={() => nav.navigate('Cài đặt')} style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
          <Icon name="settings-outline" size={23} color={c.primary} />
        </Pressable>
      ),
    }}>
      <Tabs.Screen name="Hôm nay" component={TeacherToday} options={{ tabBarIcon: tabIcon('home-outline'), headerShown: false }} />
      <Tabs.Screen name="Lịch dạy" component={TeacherSchedule} options={{ tabBarIcon: tabIcon('calendar-outline') }} />
      <Tabs.Screen name="Lớp dạy" component={TeacherClasses} options={{ tabBarIcon: tabIcon('people-outline') }} />
      <Tabs.Screen name="Giáo án" component={TeacherMaterials} options={{ tabBarIcon: tabIcon('document-text-outline') }} />
      <Tabs.Screen name="Chấm bài" component={TeacherTasks} options={{ tabBarIcon: tabIcon('clipboard-outline') }} />
    </Tabs.Navigator>
  );
}
