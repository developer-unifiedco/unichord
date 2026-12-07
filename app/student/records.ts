import {
  feeBalance,
  feeStatus,
  lessonOrder,
  type Campus,
  type Student,
} from "../school-admin/records";
export function studentRecords(s: Campus, st: Student) {
  const courseIds = new Set(st.courseIds);
  const courses = s.courses.filter((c) => courseIds.has(c.id));
  const courseNames = new Map(courses.map((c) => [c.id, c.name]));
  const teachers = new Map(s.teachers.map((t) => [t.id, t.name]));
  const lessons = (
    st.status === "Active"
      ? s.lessons.filter((l) => courseIds.has(l.courseId))
      : []
  )
    .sort(lessonOrder)
    .map((l) => ({
      ...l,
      teacher: teachers.get(l.teacherId) ?? "Unassigned",
      course: courseNames.get(l.courseId) ?? l.name,
    }));
  const boards = new Map(s.boards.map((b) => [b.id, b.name]));
  const exams = s.exams
    .filter((e) => e.studentId === st.id)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .map((e) => ({ ...e, board: boards.get(e.boardId) ?? "Unassigned" }));
  const fees = s.fees
    .filter((f) => f.studentId === st.id)
    .map((f) => ({ ...f, balance: feeBalance(s, f), status: feeStatus(s, f) }))
    .sort((a, b) => b.due.localeCompare(a.due));
  const feeById = new Map(fees.map((f) => [f.id, f]));
  const payments = s.entries
    .filter((p) => p.kind === "Fee payment" && feeById.has(p.feeId))
    .map((p) => ({ ...p, feeName: feeById.get(p.feeId)!.name }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const paymentIds = new Set(payments.map((p) => p.id));
  const messages = s.messages
    .filter((m) => {
      if (m.recipientId)
        return (
          m.recipientId === st.id ||
          (m.recipientId === "all" && st.status === "Active")
        );
      // Older reminders and receipts carry their source record ID in the event key.
      if (m.kind === "Fee reminder" && m.key.startsWith("due:"))
        return feeById.has(m.key.split(":")[1]);
      if (m.kind === "Fee receipt" && m.key.startsWith("receipt:"))
        return paymentIds.has(m.key.slice(8));
      return (
        m.kind === "Announcement" &&
        m.recipient === "All active students" &&
        st.status === "Active" &&
        !s.students.some((person) => person.name === m.recipient)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  return { courses, lessons, exams, fees, payments, messages };
}
export type StudentRecords = ReturnType<typeof studentRecords>;
export type Contact = Pick<Student, "email" | "phone" | "contact">;
export function updateContacts(
  s: Campus,
  original: Student,
  draft: Contact,
): Campus {
  const person = s.students.find((st) => st.id === original.id);
  if (!person) throw new Error("This student is no longer available.");
  const fields = ["email", "phone", "contact"] as const;
  if (fields.some((k) => person[k] !== original[k]))
    throw new Error(
      "Contact details changed. Reopen the form to see the latest version.",
    );
  const details = {
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    contact: draft.contact.trim(),
  };
  if (details.email && !/^[^\s@]+@[^\s@]+$/.test(details.email))
    throw new Error("Enter a valid email address.");
  if (fields.every((k) => person[k] === details[k])) return s;
  return {
    ...s,
    students: s.students.map((st) =>
      st.id === person.id ? { ...st, ...details } : st,
    ),
  };
}
