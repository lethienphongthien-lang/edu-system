export type TeacherRoutes = {
  'Cài đặt': undefined;
  TeacherClass: { id: string };
  TeacherClassForm: { id?: string } | undefined;
  TeacherLessonForm: { day?: string; classId?: string; planId?: string; originalDay?: string } | undefined;
  TeacherLesson: { planId: string; originalDay: string };
  TeacherTaskForm: { id?: string; classId?: string } | undefined;
  TeacherTask: { id: string };
  TeacherMaterial: { id: string };
  TeacherMaterialForm: { id?: string; classId?: string } | undefined;
  TeacherGradebook: { id: string };
  TeacherEvents: undefined;
  TeacherEventForm: { id?: string } | undefined;
  TeacherProfile: undefined;
  TeacherSemesters: undefined;
  TeacherReview: { taskId: string; learnerId: string };
};
