import { demoDate } from "../school-data";
import {
  duration,
  lessonOrder,
  saveDraft,
  weekdays,
  type Campus,
  type Lesson,
  type Teacher,
} from "../school-admin/records";

export function offsetDay(date: string, offset: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
export function mondayOf(date: string) {
  return offsetDay(
    date,
    -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7),
  );
}
export function teachingLoad(lessons: Lesson[]) {
  const total = lessons
    .filter((l) => l.status !== "Cancelled")
    .reduce((n, l) => n + duration(l), 0);
  const hours = Math.floor(total / 60),
    minutes = total % 60;
  return minutes
    ? (hours ? hours + " h " : "") + minutes + " min"
    : hours + " h";
}
export function assignments(s: Campus, teacherId: string) {
  const lessons = s.lessons
    .filter((l) => l.teacherId === teacherId)
    .sort(lessonOrder);
  const courseIds = new Set(
    lessons.filter((l) => l.status !== "Cancelled").map((l) => l.courseId),
  );
  return {
    lessons,
    courses: s.courses.filter((c) => courseIds.has(c.id)),
    students: s.students.filter(
      (st) =>
        st.status === "Active" && st.courseIds.some((id) => courseIds.has(id)),
    ),
  };
}
export type Assignments = ReturnType<typeof assignments>;
export function changeAvailability(
  s: Campus,
  original: Teacher,
  days: string[],
  start: string,
  end: string,
) {
  return saveDraft(
    s,
    { kind: "teachers", original },
    {
      name: original.name,
      email: original.email,
      instrument: original.instrument,
      days: weekdays.filter((d) => days.includes(d)).join("|"),
      start,
      end,
    },
    original.id,
    "",
  );
}
export function completeLesson(s: Campus, teacherId: string, original: Lesson) {
  const current = s.lessons.find((l) => l.id === original.id);
  if (
    !current ||
    current.teacherId !== teacherId ||
    original.teacherId !== teacherId ||
    current.status !== "Scheduled" ||
    current.date > demoDate ||
    JSON.stringify(current) !== JSON.stringify(original)
  ) {
    throw new Error(
      "This class is no longer available to complete. Reopen it from your timetable.",
    );
  }
  return {
    ...s,
    lessons: s.lessons.map((l) =>
      l.id === current.id ? { ...l, status: "Completed" } : l,
    ),
  };
}
