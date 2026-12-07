import type { Metadata } from "next";
import { seedSchools } from "../school-data";
import StudentWorkspace from "./workspace";
export const metadata: Metadata = {
  title: "UniChord · Student",
  description: "Your courses, timetable, exam records and fee history.",
};
export default async function StudentPage({
  searchParams,
}: PageProps<"/student">) {
  const { school, student } = await searchParams;
  return (
    <StudentWorkspace
      schoolId={school === undefined ? seedSchools[0].id : String(school)}
      studentId={student === undefined ? undefined : String(student)}
    />
  );
}
