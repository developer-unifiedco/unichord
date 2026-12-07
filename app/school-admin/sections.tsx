"use client";
import { useState } from "react";
import { Badge } from "../overview";
import { Choice } from "../controls";
import { dateLabel, demoDate, money, type School } from "../school-data";
import {
  duration,
  examStates,
  feeBalance,
  feeStatus,
  lessonOrder,
  queueDues,
  schoolWeek,
  totals,
  updateCampus,
  type Campus,
  type Entry,
  type Exam,
  type Fee,
  type Launch,
  type Lesson,
  type Notice,
  type Student,
  type Teacher,
} from "./records";
import { Facts, Filter, Numbers, Table } from "./tables";
export type Actions = {
  s: Campus;
  school: School;
  edit: (l: Launch) => void;
  notify: (text: string) => void;
  preview: (n: Notice) => void;
};
const name = (rows: { id: string; name: string }[], id: string) =>
  rows.find((r) => r.id === id)?.name ?? "—";
const act = (label: string, fn: () => void) => (
  <button className="text-button campus-link" onClick={fn}>
    {label}
  </button>
);
const studentLink = (s: Campus, id: string) => (
  <a className="campus-link" href={"#students/" + id}>
    {name(s.students, id)}
  </a>
);
const teacherLink = (s: Campus, id: string) => (
  <a className="campus-link" href={"#teachers/" + id}>
    {name(s.teachers, id)}
  </a>
);
export function Students({ s }: Actions) {
  const [filter, set] = useState("All students");
  return (
    <Table
      title="Student directory"
      rows={s.students.filter(
        (r) => filter === "All students" || r.status === filter,
      )}
      search={(r) =>
        [
          r.name,
          r.email,
          r.contact,
          r.phone,
          ...r.courseIds.map((id) => name(s.courses, id)),
        ].join(" ")
      }
      tools={
        <Filter
          label="Enrollment status"
          items={["All students", "Active", "Inactive"]}
          value={filter}
          set={set}
        />
      }
      cols={[
        ["Student", (r) => studentLink(s, r.id)],
        [
          "Courses",
          (r) =>
            r.courseIds.map((id) => name(s.courses, id)).join(", ") ||
            "Unassigned",
        ],
        ["Contact", (r) => r.phone || r.email || "—"],
        ["Enrollment", (r) => <Badge value={r.status} />],
      ]}
    />
  );
}
export function Teachers({ s }: Actions) {
  return (
    <Table
      title="Faculty directory"
      rows={s.teachers}
      search={(r) => r.name + " " + r.instrument + " " + r.email}
      cols={[
        ["Teacher", (r) => teacherLink(s, r.id)],
        ["Discipline", (r) => r.instrument],
        ["Available days", (r) => r.days.join(" · ")],
        ["Hours this week", (r) => weekHours(s, r.id)],
      ]}
    />
  );
}
const weekHours = (s: Campus, id: string, completedOnly = false) =>
  (
    s.lessons
      .filter(
        (l) =>
          l.teacherId === id &&
          schoolWeek(l) &&
          (!completedOnly || l.status === "Completed"),
      )
      .reduce((n, l) => n + duration(l), 0) / 60
  ).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + " h";
export function Lessons({
  s,
  edit,
  rows,
  title = "Class timetable",
}: Pick<Actions, "s" | "edit"> & { rows: Lesson[]; title?: string }) {
  const [range, set] = useState("All dates");
  const list = rows
    .filter(
      (l) =>
        range === "All dates" ||
        (range === "Today" ? l.date === demoDate : schoolWeek(l)),
    )
    .sort(lessonOrder);
  return (
    <Table
      title={title}
      rows={list}
      tools={
        <Filter
          label="Timetable period"
          items={["All dates", "This week", "Today"]}
          value={range}
          set={set}
        />
      }
      search={(l) =>
        [
          l.name,
          name(s.teachers, l.teacherId),
          name(s.courses, l.courseId),
          l.room,
          l.date,
          l.status,
        ].join(" ")
      }
      cols={[
        [
          "Class",
          (l) => act(l.name, () => edit({ kind: "lessons", original: l })),
        ],
        [
          "Date & time",
          (l) => (
            <>
              {dateLabel(l.date)}
              <small>
                {l.start}–{l.end}
              </small>
            </>
          ),
        ],
        ["Teacher", (l) => teacherLink(s, l.teacherId)],
        ["Room", (l) => l.room],
        ["Status", (l) => <Badge value={l.status} />],
      ]}
    />
  );
}
export function Courses(a: Actions) {
  const { s, edit } = a;
  return (
    <>
      <Table
        title="Course catalog"
        rows={s.courses}
        search={(r) => r.name + " " + r.instrument + " " + r.level}
        tools={act("Add course", () => edit({ kind: "courses" }))}
        cols={[
          [
            "Course",
            (r) => act(r.name, () => edit({ kind: "courses", original: r })),
          ],
          ["Discipline", (r) => r.instrument],
          ["Level", (r) => r.level],
          [
            "Enrolled",
            (r) =>
              s.students.filter(
                (st) => st.status === "Active" && st.courseIds.includes(r.id),
              ).length,
          ],
          ["Monthly tuition", (r) => money(r.tuition)],
        ]}
      />
      <Lessons {...a} rows={s.lessons} />
    </>
  );
}
export function ExamList({
  s,
  edit,
  rows,
}: {
  s: Campus;
  edit: Actions["edit"];
  rows: Exam[];
}) {
  const [filter, set] = useState("All stages");
  return (
    <Table
      title="Exam registrations"
      rows={rows
        .filter((r) => filter === "All stages" || r.status === filter)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))}
      tools={
        <Filter
          label="Exam progress"
          items={["All stages", ...examStates]}
          value={filter}
          set={set}
        />
      }
      search={(r) =>
        [
          name(s.students, r.studentId),
          name(s.boards, r.boardId),
          r.subject,
          r.grade,
          r.notes,
        ].join(" ")
      }
      cols={[
        ["Student", (r) => studentLink(s, r.studentId)],
        [
          "Exam",
          (r) =>
            act(r.subject + " · " + r.grade, () =>
              edit({ kind: "exams", original: r }),
            ),
        ],
        ["Board", (r) => name(s.boards, r.boardId)],
        [
          "Scheduled",
          (r) => (
            <>
              {dateLabel(r.date)}
              <small>{r.time}</small>
            </>
          ),
        ],
        ["Progress", (r) => <Badge value={r.status} />],
        ["Result notes", (r) => r.notes || "—"],
      ]}
    />
  );
}
export function Exams(a: Actions) {
  return (
    <>
      <ExamList {...a} rows={a.s.exams} />
      <Table
        title="Examination boards"
        rows={a.s.boards}
        search={(r) => r.name}
        tools={act("Add board", () => a.edit({ kind: "boards" }))}
        cols={[
          [
            "Board name",
            (r) => act(r.name, () => a.edit({ kind: "boards", original: r })),
          ],
          [
            "Registrations",
            (r) => a.s.exams.filter((e) => e.boardId === r.id).length,
          ],
        ]}
      />
    </>
  );
}
export function FeeList({
  s,
  school,
  edit,
  notify,
  rows,
  title = "Student fees",
}: Actions & { rows: Fee[]; title?: string }) {
  const [filter, set] = useState("All fees");
  return (
    <Table
      title={title}
      rows={rows.filter(
        (r) => filter === "All fees" || feeStatus(s, r) === filter,
      )}
      search={(r) => [r.name, name(s.students, r.studentId), r.due].join(" ")}
      tools={
        <Filter
          label="Fee status"
          items={["All fees", "Pending", "Part paid", "Overdue", "Paid"]}
          value={filter}
          set={set}
        />
      }
      cols={[
        ["Student", (r) => studentLink(s, r.studentId)],
        [
          "Fee",
          (r) => (
            <>
              {r.name}
              <small>Due {dateLabel(r.due)}</small>
            </>
          ),
        ],
        ["Charged", (r) => money(r.amount)],
        ["Balance", (r) => money(feeBalance(s, r))],
        ["Status", (r) => <Badge value={feeStatus(s, r)} />],
        [
          "Actions",
          (r) =>
            feeBalance(s, r) > 0 ? (
              <div className="row-actions">
                {act("Pay", () => edit({ kind: "payment", feeId: r.id }))}
                {act("Remind", async () => {
                  try {
                    await updateCampus(school.id, (data) =>
                      queueDues(data, school.name, r.id),
                    );
                    notify("Reminder available in the local outbox.");
                  } catch {
                    notify("Could not save the reminder.");
                  }
                })}
              </div>
            ) : (
              "—"
            ),
        ],
      ]}
    />
  );
}
function Ledger({
  s,
  rows,
  title,
}: {
  s: Campus;
  rows: Entry[];
  title: string;
}) {
  const byFee = new Map(s.fees.map((f) => [f.id, f])),
    byStudent = new Map(s.students.map((st) => [st.id, st.name]));
  const who = (r: Entry) =>
    byStudent.get(byFee.get(r.feeId)?.studentId ?? "") ?? "";
  return (
    <Table
      title={title}
      rows={[...rows].sort((a, b) => b.date.localeCompare(a.date))}
      search={(r) =>
        [r.date, who(r), r.name, r.kind, r.method, r.reference].join(" ")
      }
      cols={[
        ["Date", (r) => dateLabel(r.date)],
        [
          "Description",
          (r) => (
            <>
              {r.name}
              <small>{who(r)}</small>
            </>
          ),
        ],
        ["Type", (r) => r.kind],
        ["Method", (r) => r.method],
        ["Amount", (r) => money(r.amount)],
        ["Reference", (r) => r.reference || "—"],
      ]}
    />
  );
}
export function Fees(a: Actions) {
  const { s } = a;
  const payments = s.entries.filter((r) => r.kind === "Fee payment");
  return (
    <>
      <Numbers
        items={[
          [
            "Outstanding balance",
            money(s.fees.reduce((v, f) => v + feeBalance(s, f), 0)),
          ],
          [
            "Overdue fees",
            s.fees.filter((f) => feeStatus(s, f) === "Overdue").length,
          ],
          ["Fees collected", money(totals(payments).income)],
        ]}
      />
      <FeeList {...a} rows={s.fees} />
      <Ledger s={s} rows={payments} title="Payment history" />
    </>
  );
}
export function StudentDetail({
  a,
  student: r,
}: {
  a: Actions;
  student: Student;
}) {
  const { s } = a,
    fees = s.fees.filter((f) => f.studentId === r.id),
    ids = new Set(fees.map((f) => f.id));
  return (
    <>
      <Facts
        title="Enrollment & contact"
        values={[
          ["Enrollment", <Badge key="status" value={r.status} />],
          [
            "Courses",
            r.courseIds.map((id) => name(s.courses, id)).join(", ") ||
              "Unassigned",
          ],
          ["Email", r.email || "—"],
          ["Parent or guardian", r.contact || "—"],
          ["Phone", r.phone || "—"],
        ]}
      >
        <div className="profile-actions">
          <a
            className="primary"
            href={
              "/student?" +
              new URLSearchParams({ school: a.school.id, student: r.id })
            }
          >
            Open student workspace
          </a>
          {act("Issue fee", () => a.edit({ kind: "fees", studentId: r.id }))}
          {act("Register for exam", () =>
            a.edit({ kind: "exams", studentId: r.id }),
          )}
        </div>
      </Facts>
      <Lessons
        {...a}
        rows={
          r.status === "Active"
            ? s.lessons.filter((l) => r.courseIds.includes(l.courseId))
            : []
        }
      />
      <ExamList {...a} rows={s.exams.filter((e) => e.studentId === r.id)} />
      <FeeList {...a} rows={fees} />
      <Ledger
        s={s}
        rows={s.entries.filter((e) => ids.has(e.feeId))}
        title="Payment history"
      />
    </>
  );
}
export function TeacherDetail({
  a,
  teacher: r,
}: {
  a: Actions;
  teacher: Teacher;
}) {
  return (
    <>
      <Facts
        title="Teaching profile"
        values={[
          ["Discipline", r.instrument],
          ["Email", r.email || "—"],
          ["Available days", r.days.join(" · ")],
          ["Available hours", r.start + "–" + r.end],
          ["Timetabled this week", weekHours(a.s, r.id)],
          ["Completed this week", weekHours(a.s, r.id, true)],
        ]}
      >
        <div className="profile-actions">
          <a
            className="primary"
            href={
              "/teacher?" +
              new URLSearchParams({ school: a.school.id, teacher: r.id })
            }
          >
            Open teacher workspace
          </a>
        </div>
      </Facts>
      <Lessons
        {...a}
        title="Assigned classes"
        rows={a.s.lessons.filter((l) => l.teacherId === r.id)}
      />
    </>
  );
}
export function Finance({ s }: Actions) {
  const months = Array.from(
    new Set([
      demoDate.slice(0, 7),
      ...s.entries.map((e) => e.date.slice(0, 7)),
    ]),
  )
    .sort()
    .reverse();
  const [month, set] = useState(months[0]);
  const rows = s.entries.filter(
    (e) => month === "All months" || e.date.startsWith(month),
  );
  const total = totals(rows);
  return (
    <>
      <div className="campus-period">
        <Choice
          label="Report period"
          value={month}
          items={["All months", ...months]}
          getLabel={(v) =>
            v === "All months"
              ? v
              : new Intl.DateTimeFormat("en-GB", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                }).format(new Date(v + "-01T12:00:00Z"))
          }
          onChange={set}
        />
      </div>
      <Numbers
        items={[
          ["Cash received", money(total.income)],
          ["Expenses", money(total.expense)],
          ["Net cash flow", money(total.net)],
        ]}
      />
      <Ledger s={s} rows={rows} title="Cash ledger" />
    </>
  );
}
export function Messages({ s, school, notify, preview }: Actions) {
  const names = {
    fees: "Overdue fee reminders",
    receipts: "Payment receipts",
    exams: "Exam updates",
  };
  return (
    <>
      <Table
        title="WhatsApp outbox"
        rows={s.messages}
        search={(r) => [r.kind, r.recipient, r.body].join(" ")}
        empty="Announcements and reminders appear here when prepared."
        cols={[
          ["Recipient", (r) => act(r.recipient, () => preview(r))],
          ["Message type", (r) => r.kind],
          ["Preview", (r) => <span className="campus-excerpt">{r.body}</span>],
          ["Prepared", (r) => dateLabel(r.date)],
        ]}
      />
      <section className="panel">
        <h2>Automatic messages</h2>
        <p className="muted">
          Messages are prepared in this browser for preview.
        </p>
        <div className="campus-settings">
          {(Object.keys(names) as (keyof typeof names)[]).map((key) => (
            <div className="row" key={key}>
              <span>{names[key]}</span>
              <Choice
                label={names[key]}
                value={s.automation[key] ? "Enabled" : "Paused"}
                items={["Enabled", "Paused"]}
                onChange={async (v) => {
                  try {
                    await updateCampus(school.id, (data) => {
                      const next = {
                        ...data,
                        automation: {
                          ...data.automation,
                          [key]: v === "Enabled",
                        },
                      };
                      return key === "fees"
                        ? queueDues(next, school.name)
                        : next;
                    });
                  } catch {
                    notify("Could not save message settings.");
                  }
                }}
              />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
