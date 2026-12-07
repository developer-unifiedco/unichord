import type { Metadata } from "next";
import Workspace from "./workspace";
import { seedSchools } from "../school-data";
export const metadata: Metadata = {
  title: "UniChord · School Admin",
  description:
    "Manage your music school’s classes, students, teachers, exams and fees.",
};
export default async function SchoolAdminPage({
  searchParams,
}: PageProps<"/school-admin">) {
  const school = (await searchParams).school;
  return (
    <Workspace
      schoolId={typeof school === "string" ? school : seedSchools[0].id}
    />
  );
}
