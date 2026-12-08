import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef, DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Platform, View } from 'react-native';
import { useEffect, useRef } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import CalendarScreen from './src/screens/CalendarScreen';
import DeadlineScreen from './src/screens/DeadlineScreen';
import NotesScreen from './src/screens/NotesScreen';
import PomodoroScreen from './src/screens/PomodoroScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import TodayScreen from './src/screens/TodayScreen';
import SubjectListScreen from './src/screens/SubjectListScreen';
import ClassDetail from './src/screens/details/ClassDetail';
import DeadlineDetail from './src/screens/details/DeadlineDetail';
import NoteDetail from './src/screens/details/NoteDetail';
import SubjectDetail from './src/screens/details/SubjectDetail';
import ClassForm from './src/screens/forms/ClassForm';
import DeadlineForm from './src/screens/forms/DeadlineForm';
import NoteForm from './src/screens/forms/NoteForm';
import SubjectForm from './src/screens/forms/SubjectForm';
import SemesterListScreen from './src/screens/SemesterListScreen';
import WeeklyReviewScreen from './src/screens/WeeklyReviewScreen';
import ExamListScreen from './src/screens/ExamListScreen';
import QuizScreen from './src/screens/QuizScreen';
import ExamDetail from './src/screens/details/ExamDetail';
import ExamForm from './src/screens/forms/ExamForm';
import { loadApiKey } from './src/ai';
import ProfileForm from './src/screens/forms/ProfileForm';
import SemesterForm from './src/screens/forms/SemesterForm';
import { profileComplete, useStore } from './src/store';
import { startSummaryScheduler } from './src/summary';
import { useHydrated, useMode } from './src/mode';
import { ModeSetup } from './src/mode-choice';
import { TeacherClassDetail, TeacherLessonDetail, TeacherTaskDetail } from './src/teacher/details';
import { TeacherClassForm, TeacherLessonForm, TeacherReviewForm, TeacherTaskForm } from './src/teacher/forms';
import { TeacherTabs } from './src/teacher/home';
import { TeacherSemesters, TeacherEventForm, TeacherEvents, TeacherGradebook, TeacherProfileForm } from './src/teacher/extras';
import { TeacherMaterialDetail, TeacherMaterialForm } from './src/teacher/materials';
import { startTeacherReminders } from './src/teacher/reminders';
import { useTeacher } from './src/teacher/store';
import type { IconName } from './src/types';
import { useColors } from './src/ui';

const navRef = createNavigationContainerRef<any>();
const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const tab = (on: IconName, off: IconName) => ({
  tabBarIcon: ({ focused, color }: { focused: boolean; color: string }) => (
    <Ionicons name={focused ? on : off} size={24} color={color} />
  ),
});

// Tiêu đề biểu mẫu: "Thêm ..." khi tạo mới, "Sửa ..." khi có id
const form = (what: string) => ({ route }: { route: { params?: object } }) => ({
  title: `${(route.params as { id?: string } | undefined)?.id ? 'Sửa' : 'Thêm'} ${what}`,
  presentation: 'modal' as const,
});

function Tabs() {
  const c = useColors();
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.border, height: Platform.OS === 'web' ? 70 : 62, paddingTop: 6, paddingBottom: Platform.OS === 'web' ? 14 : 8, elevation: 0 },
        headerStyle: { backgroundColor: c.bg, ...(Platform.OS === 'web' ? { height: 52 } : {}) },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '800', fontSize: 26, letterSpacing: -0.7, color: c.text },
        headerTitleAlign: 'left',
      }}>
      <Tab.Screen name="Hôm nay" component={TodayScreen} options={{ ...tab('home', 'home-outline'), headerShown: false }} />
      <Tab.Screen name="Lịch học" component={ScheduleScreen} options={tab('calendar', 'calendar-outline')} />
      <Tab.Screen name="Deadline" component={DeadlineScreen} options={{ ...tab('alarm', 'alarm-outline'), title: 'Bài tập' }} />
      <Tab.Screen name="Ghi chú" component={NotesScreen} options={tab('document-text', 'document-text-outline')} />
      <Tab.Screen name="Pomodoro" component={PomodoroScreen} options={tab('timer', 'timer-outline')} />
    </Tab.Navigator>
  );
}

export default function App() {
  const c = useColors();
  const studentReady = useHydrated(useStore.persist);
  const teacherReady = useHydrated(useTeacher.persist);
  const modeReady = useHydrated(useMode.persist);
  const savedMode = useMode((state) => state.mode);
  const setMode = useMode((state) => state.setMode);
  const hasStudentData = useStore((state) => Object.values(state.profile).some(Boolean) || state.semesters.length > 1 ||
    !!(state.subjects.length || state.classes.length || state.notes.length || state.deadlines.length || state.exams.length ||
      state.attendance.length || Object.keys(state.focus).length));
  const mode = savedMode ?? (hasStudentData ? 'student' : null);
  const prompted = useRef(false);

  useEffect(() => { if (studentReady) return startSummaryScheduler(); }, [studentReady]);
  useEffect(() => { if (teacherReady) return startTeacherReminders(); }, [teacherReady]);
  useEffect(() => { loadApiKey(); }, []);

  useEffect(() => {
    if (studentReady && modeReady && !savedMode && hasStudentData) setMode('student');
  }, [studentReady, modeReady, savedMode, hasStudentData, setMode]);

  const promptProfile = () => {
    if (mode === 'student' && !prompted.current && !profileComplete(useStore.getState().profile)) {
      prompted.current = true;
      navRef.navigate('Profile');
    }
  };

  const base = c.dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, primary: c.primary, background: c.bg, card: c.bg, text: c.text, border: c.border } };
  return (
    <SafeAreaProvider>
      {!studentReady || !teacherReady || !modeReady ? (
        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.bg }}><ActivityIndicator color={c.primary} /></View>
      ) : !mode ? <ModeSetup /> : (
        <NavigationContainer key={mode} theme={theme} ref={navRef} onReady={promptProfile}>
          <Stack.Navigator screenOptions={{ headerShadowVisible: false, headerTitleStyle: { fontWeight: '800' } }}>
            {mode === 'teacher' ? (
              <Stack.Group>
                <Stack.Screen name="TeacherMain" component={TeacherTabs} options={{ headerShown: false }} />
                <Stack.Screen name="TeacherClass" component={TeacherClassDetail} options={{ title: 'Chi tiết lớp' }} />
                <Stack.Screen name="TeacherClassForm" component={TeacherClassForm} options={form('lớp dạy')} />
                <Stack.Screen name="TeacherLesson" component={TeacherLessonDetail} options={{ title: 'Sổ dạy & điểm danh' }} />
                <Stack.Screen name="TeacherLessonForm" component={TeacherLessonForm} options={({ route }) => ({
                  title: (route.params as { planId?: string } | undefined)?.planId ? 'Đổi lịch buổi dạy' : 'Thêm tiết dạy', presentation: 'modal',
                })} />
                <Stack.Screen name="TeacherTask" component={TeacherTaskDetail} options={{ title: 'Theo dõi bài nộp' }} />
                <Stack.Screen name="TeacherTaskForm" component={TeacherTaskForm} options={form('bài cần theo dõi')} />
                <Stack.Screen name="TeacherMaterial" component={TeacherMaterialDetail} options={{ title: 'Giáo án' }} />
                <Stack.Screen name="TeacherMaterialForm" component={TeacherMaterialForm} options={form('giáo án')} />
                <Stack.Screen name="TeacherGradebook" component={TeacherGradebook} options={{ title: 'Sổ điểm' }} />
                <Stack.Screen name="TeacherEvents" component={TeacherEvents} options={{ title: 'Lịch công tác' }} />
                <Stack.Screen name="TeacherEventForm" component={TeacherEventForm} options={form('lịch công tác')} />
                <Stack.Screen name="TeacherSemesters" component={TeacherSemesters} options={{ title: 'Học kỳ' }} />
                <Stack.Screen name="TeacherProfile" component={TeacherProfileForm} options={{ title: 'Hồ sơ giáo viên', presentation: 'modal' }} />
                <Stack.Screen name="TeacherReview" component={TeacherReviewForm} options={{ title: 'Kết quả bài làm', presentation: 'modal' }} />
              </Stack.Group>
            ) : (
              <Stack.Group>
                <Stack.Screen name="Main" component={Tabs} options={{ headerShown: false }} />
                <Stack.Screen name="Lịch" component={CalendarScreen} options={{ title: 'Lịch tháng' }} />
                <Stack.Screen name="ExamList" component={ExamListScreen} options={{ title: 'Lịch thi' }} />
                <Stack.Screen name="ExamDetail" component={ExamDetail} options={{ title: 'Chi tiết kỳ thi' }} />
                <Stack.Screen name="ExamForm" component={ExamForm} options={form('kỳ thi')} />
                <Stack.Screen name="Quiz" component={QuizScreen} options={{ title: 'Ôn tập' }} />
                <Stack.Screen name="WeeklyReview" component={WeeklyReviewScreen} options={{ title: 'Tổng kết tuần' }} />
                <Stack.Screen name="SemesterList" component={SemesterListScreen} options={{ title: 'Học kỳ' }} />
                <Stack.Screen name="SemesterForm" component={SemesterForm} options={form('học kỳ')} />
                <Stack.Screen name="Profile" component={ProfileForm} options={{ title: 'Hồ sơ học sinh', presentation: 'modal' }} />
                <Stack.Screen name="SubjectList" component={SubjectListScreen} options={{ title: 'Môn học & điểm' }} />
                <Stack.Screen name="SubjectDetail" component={SubjectDetail} options={{ title: 'Chi tiết môn học' }} />
                <Stack.Screen name="SubjectForm" component={SubjectForm} options={form('môn học')} />
                <Stack.Screen name="ClassDetail" component={ClassDetail} options={{ title: 'Chi tiết tiết học' }} />
                <Stack.Screen name="ClassForm" component={ClassForm} options={form('tiết học')} />
                <Stack.Screen name="DeadlineDetail" component={DeadlineDetail} options={{ title: 'Chi tiết bài tập' }} />
                <Stack.Screen name="DeadlineForm" component={DeadlineForm} options={form('bài tập')} />
                <Stack.Screen name="NoteDetail" component={NoteDetail} options={{ title: 'Ghi chú' }} />
                <Stack.Screen name="NoteForm" component={NoteForm} options={form('ghi chú')} />
              </Stack.Group>
            )}
            <Stack.Screen name="Cài đặt" component={SettingsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      )}
      <StatusBar style={c.dark ? 'light' : 'dark'} />
    </SafeAreaProvider>
  );
}
