import type { Metadata } from "next";
import { seedSchools } from "../school-data";
import TeacherWorkspace from "./workspace";

export const metadata: Metadata = {
  title: "UniChord · Teacher",
  description:
    "Your teaching timetable, class rosters, working hours and availability.",
};
export default async function TeacherPage({
  searchParams,
}: PageProps<"/teacher">) {
  const params = await searchParams;
  return (
    <TeacherWorkspace
      schoolId={
        params.school === undefined ? seedSchools[0].id : String(params.school)
      }
      teacherId={
        params.teacher === undefined ? undefined : String(params.teacher)
      }
    />
  );
}
