"use client";
import { useState, type ReactNode } from "react";
import { Modal } from "../controls";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  GraduationCap,
  Music2,
} from "../icons";
import { Badge } from "../overview";
import { dateLabel, demoDate, errorMessage, money } from "../school-data";
import {
  examStates,
  updateCampus,
  type Student,
} from "../school-admin/records";
import { Facts, Filter, Numbers, Table } from "../school-admin/tables";
import { updateContacts, type Contact, type StudentRecords } from "./records";

export function recordLink(section: string, id: string) {
  return "#" + section + "/" + encodeURIComponent(id);
}
const shortDate = (day: string) => dateLabel(day).replace(/\s\d{4}$/, "");
const openExams = (data: StudentRecords) =>
  data.exams.filter(
    (e) => e.date >= demoDate && ["Registered", "Preparing"].includes(e.status),
  );
export function Overview({ data: d }: { data: StudentRecords }) {
  const lessons = d.lessons.filter(
    (l) => l.status === "Scheduled" && l.date >= demoDate,
  );
  const next = lessons[0],
    exams = openExams(d),
    exam = exams[0];
  const balance = d.fees.reduce((n, f) => n + f.balance, 0);
  const owed = d.fees
    .filter((f) => f.balance > 0)
    .sort((a, b) => a.due.localeCompare(b.due))[0];
  const agenda = [
    ...lessons.map((l) => ({
      id: "classes/" + l.id,
      name: l.name,
      detail: l.teacher + " · " + l.room,
      date: l.date,
      time: l.start,
      Icon: Music2,
    })),
    ...exams.map((e) => ({
      id: "exams/" + e.id,
      name: e.subject + " · " + e.grade,
      detail: e.board,
      date: e.date,
      time: e.time,
      Icon: GraduationCap,
    })),
  ]
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 5);
  return (
    <div className="student-overview">
      <section className="panel student-next">
        <div className="row">
          <span>Next lesson</span>
          <Music2 size={21} />
        </div>
        <div>
          <h2>{next?.name ?? "No upcoming lessons"}</h2>
          <p>
            {next
              ? next.teacher + " · " + next.room
              : "Your next scheduled lesson will appear here."}
          </p>
        </div>
        <div className="student-card-foot">
          <span>
            {next
              ? shortDate(next.date) + " · " + next.start + "–" + next.end
              : ""}
          </span>
          <a
            className="secondary"
            href={next ? recordLink("classes", next.id) : "#classes"}
          >
            {next ? "View lesson" : "View classes"} <ArrowUpRight size={15} />
          </a>
        </div>
      </section>
      <section className="panel student-summary">
        <div className="row">
          <h2>Exam desk</h2>
          <i className="student-symbol">
            <GraduationCap size={18} />
          </i>
        </div>
        <div className="student-summary-main">
          {exam ? (
            <>
              <small>{exam.board}</small>
              <h3>
                {exam.subject} · {exam.grade}
              </h3>
              <p>
                {dateLabel(exam.date)} · {exam.time}
              </p>
              <Badge value={exam.status} />
            </>
          ) : (
            <>
              <h3>No upcoming exams</h3>
              <p>
                {d.exams.length
                  ? d.exams.length + " examination records"
                  : "Registrations will appear here."}
              </p>
            </>
          )}
        </div>
        <a
          className="text-button"
          href={exam ? recordLink("exams", exam.id) : "#exams"}
        >
          {exam ? "View registration" : "View exam records"}{" "}
          <ArrowRight size={15} />
        </a>
      </section>
      <section className="panel student-summary">
        <div className="row">
          <h2>Fee balance</h2>
          <i className="student-symbol">
            <CreditCard size={17} />
          </i>
        </div>
        <div className="student-summary-main">
          <strong className="student-amount">{money(balance)}</strong>
          <p>
            {owed
              ? owed.name + " · Due " + shortDate(owed.due)
              : "No outstanding fees"}
          </p>
          {owed && <Badge value={owed.status} />}
        </div>
        <a className="text-button" href="#fees">
          Fees &amp; payments <ArrowRight size={15} />
        </a>
      </section>
      <section className="panel student-agenda">
        <div className="table-head">
          <h2>Coming up</h2>
          <CalendarDays size={18} />
        </div>
        {agenda.length ? (
          agenda.map(({ id, name, detail, date, time, Icon }) => (
            <a className="student-agenda-row" href={"#" + id} key={id}>
              <span className="student-date">
                <small>
                  {new Date(date + "T12:00:00Z").toLocaleDateString("en-GB", {
                    month: "short",
                    timeZone: "UTC",
                  })}
                </small>
                <b>{Number(date.slice(-2))}</b>
              </span>
              <span>
                <strong>{name}</strong>
                <small>{detail}</small>
              </span>
              <span className="student-agenda-time">
                <Icon size={14} /> {time}
              </span>
            </a>
          ))
        ) : (
          <p className="empty">No classes or exams scheduled.</p>
        )}
      </section>
      <section className="panel student-enrollments">
        <div className="table-head">
          <h2>My courses</h2>
          <span>{d.courses.length}</span>
        </div>
        {d.courses.length ? (
          d.courses.map((c) => (
            <a
              key={c.id}
              href={recordLink("courses", c.id)}
              className="student-course"
            >
              <span className="student-symbol">
                <Music2 size={18} />
              </span>
              <span>
                <strong>{c.name}</strong>
                <small>
                  {c.instrument} · {c.level}
                </small>
              </span>
              <ArrowUpRight size={15} />
            </a>
          ))
        ) : (
          <p className="empty">No courses assigned.</p>
        )}
      </section>
    </div>
  );
}
export function Courses({ data: d }: { data: StudentRecords }) {
  return (
    <Table
      title="Enrolled courses"
      rows={d.courses}
      search={(c) => [c.name, c.level, c.instrument].join(" ")}
      cols={[
        [
          "Course",
          (c) => (
            <a className="campus-link" href={recordLink("courses", c.id)}>
              {c.name}
            </a>
          ),
        ],
        ["Discipline", (c) => c.instrument],
        ["Level", (c) => c.level],
        ["Monthly tuition", (c) => money(c.tuition)],
      ]}
      empty="No courses assigned."
    />
  );
}
export function Classes({ lessons }: { lessons: StudentRecords["lessons"] }) {
  const [filter, set] = useState("All classes");
  return (
    <Table
      title="Class timetable"
      rows={lessons.filter(
        (l) => filter === "All classes" || l.status === filter,
      )}
      tools={
        <Filter
          label="Class status"
          items={["All classes", "Scheduled", "Completed", "Cancelled"]}
          value={filter}
          set={set}
        />
      }
      search={(l) => [l.name, l.course, l.teacher, l.room, l.date].join(" ")}
      cols={[
        [
          "Lesson",
          (l) => (
            <a className="campus-link" href={recordLink("classes", l.id)}>
              {l.name}
            </a>
          ),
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
        ["Teacher", (l) => l.teacher],
        ["Room", (l) => l.room],
        ["Status", (l) => <Badge value={l.status} />],
      ]}
      empty="No classes in this view."
    />
  );
}
export function Exams({ data: d }: { data: StudentRecords }) {
  const [filter, set] = useState("All stages");
  return (
    <Table
      title="Exam registrations & results"
      rows={d.exams.filter(
        (e) => filter === "All stages" || e.status === filter,
      )}
      tools={
        <Filter
          label="Exam progress"
          items={["All stages", ...examStates]}
          value={filter}
          set={set}
        />
      }
      search={(e) =>
        [e.subject, e.grade, e.board, e.status, e.notes, e.date].join(" ")
      }
      cols={[
        [
          "Exam",
          (e) => (
            <a className="campus-link" href={recordLink("exams", e.id)}>
              {e.subject} · {e.grade}
            </a>
          ),
        ],
        ["Board", (e) => e.board],
        ["Date", (e) => dateLabel(e.date)],
        ["Time", (e) => e.time],
        ["Progress", (e) => <Badge value={e.status} />],
      ]}
      empty="No exam registrations in this view."
    />
  );
}
export function PaymentHistory({
  payments,
}: {
  payments: StudentRecords["payments"];
}) {
  return (
    <Table
      title="Payment history"
      rows={payments}
      search={(p) =>
        [p.feeName, p.amount, p.reference, p.method, p.date].join(" ")
      }
      cols={[
        [
          "Fee",
          (p) => (
            <a className="campus-link" href={recordLink("receipts", p.id)}>
              {p.feeName}
            </a>
          ),
        ],
        ["Payment date", (p) => dateLabel(p.date)],
        ["Amount", (p) => money(p.amount)],
        ["Method", (p) => p.method],
        ["Reference", (p) => p.reference || "—"],
      ]}
      empty="No payments recorded."
    />
  );
}
export function Fees({ data: d }: { data: StudentRecords }) {
  const [filter, set] = useState("All fees");
  return (
    <>
      <Numbers
        items={[
          ["Total billed", money(d.fees.reduce((n, f) => n + f.amount, 0))],
          [
            "Payments received",
            money(d.payments.reduce((n, p) => n + p.amount, 0)),
          ],
          [
            "Outstanding balance",
            money(d.fees.reduce((n, f) => n + f.balance, 0)),
          ],
        ]}
      />
      <Table
        title="Fee statement"
        rows={d.fees.filter(
          (f) => filter === "All fees" || f.status === filter,
        )}
        tools={
          <Filter
            label="Fee status"
            items={["All fees", "Paid", "Part paid", "Overdue", "Pending"]}
            value={filter}
            set={set}
          />
        }
        search={(f) => [f.name, f.due, f.status].join(" ")}
        cols={[
          [
            "Fee",
            (f) => (
              <a className="campus-link" href={recordLink("fees", f.id)}>
                {f.name}
              </a>
            ),
          ],
          ["Due", (f) => dateLabel(f.due)],
          ["Billed", (f) => money(f.amount)],
          ["Balance", (f) => money(f.balance)],
          ["Status", (f) => <Badge value={f.status} />],
        ]}
        empty="No fees in this view."
      />
      <PaymentHistory payments={d.payments} />
    </>
  );
}
export function Messages({ data: d }: { data: StudentRecords }) {
  return (
    <Table
      title="School messages"
      rows={d.messages}
      search={(m) => [m.kind, m.body, m.date].join(" ")}
      cols={[
        [
          "Message",
          (m) => (
            <a className="campus-link" href={recordLink("messages", m.id)}>
              {m.kind}
            </a>
          ),
        ],
        ["Preview", (m) => <span className="campus-excerpt">{m.body}</span>],
        ["Date", (m) => dateLabel(m.date)],
      ]}
      empty="Your school’s announcements, fee reminders and exam updates appear here."
    />
  );
}
export function Profile({
  student,
  school,
  courses,
  edit,
}: {
  student: Student;
  school: string;
  courses: StudentRecords["courses"];
  edit: () => void;
}) {
  return (
    <div className="profile-grid">
      <Facts
        title="Enrollment"
        values={[
          ["Student", student.name],
          ["School", school],
          ["Enrollment", <Badge key="status" value={student.status} />],
          ["Courses", courses.map((c) => c.name).join(", ") || "Unassigned"],
        ]}
      />
      <Facts
        title="Contact details"
        values={[
          ["Email", student.email || "—"],
          ["Phone", student.phone || "—"],
          ["Parent or guardian", student.contact || "—"],
        ]}
      >
        <div className="profile-actions">
          <button className="primary" onClick={edit}>
            Edit contact details
          </button>
        </div>
      </Facts>
    </div>
  );
}
export function ContactEditor({
  schoolId,
  original,
  close,
  done,
}: {
  schoolId: string;
  original: Student;
  close: () => void;
  done: () => void;
}) {
  const [draft, set] = useState<Contact>({
      email: original.email,
      phone: original.phone,
      contact: original.contact,
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <Modal title="Edit contact details" close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setBusy(true);
          try {
            await updateCampus(schoolId, (s) =>
              updateContacts(s, original, draft),
            );
            done();
          } catch (e) {
            setError(errorMessage(e));
            setBusy(false);
          }
        }}
      >
        {(
          [
            { key: "email", label: "Email", type: "email", auto: "email" },
            { key: "phone", label: "Phone", type: "tel", auto: "tel" },
            {
              key: "contact",
              label: "Parent or guardian",
              type: "text",
              auto: "off",
            },
          ] as const
        ).map((f) => (
          <label key={f.key}>
            {f.label}
            <input
              type={f.type}
              name={f.key}
              autoComplete={f.auto}
              maxLength={120}
              value={draft[f.key]}
              onChange={(e) => set({ ...draft, [f.key]: e.target.value })}
            />
          </label>
        ))}
        {error && <p role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save contact details"}
        </button>
      </form>
    </Modal>
  );
}
export function detailFor(
  d: StudentRecords,
  section: string,
  id: string,
  person: string,
  school: string,
): { title: string; content: ReactNode } | undefined {
  switch (section) {
    case "courses": {
      const c = d.courses.find((c) => c.id === id);
      if (c)
        return {
          title: c.name,
          content: (
            <>
              <Facts
                title="Course details"
                values={[
                  ["Discipline", c.instrument],
                  ["Level", c.level],
                  ["Monthly tuition", money(c.tuition)],
                ]}
              />
              <Classes lessons={d.lessons.filter((l) => l.courseId === id)} />
            </>
          ),
        };
      break;
    }
    case "classes": {
      const l = d.lessons.find((l) => l.id === id);
      if (l)
        return {
          title: l.name,
          content: (
            <Facts
              title="Lesson details"
              values={[
                [
                  "Course",
                  <a
                    key={l.courseId}
                    className="campus-link"
                    href={recordLink("courses", l.courseId)}
                  >
                    {l.course}
                  </a>,
                ],
                ["Teacher", l.teacher],
                ["Date", dateLabel(l.date)],
                ["Time", l.start + "–" + l.end],
                ["Room", l.room],
                ["Status", <Badge key="status" value={l.status} />],
              ]}
            />
          ),
        };
      break;
    }
    case "exams": {
      const e = d.exams.find((e) => e.id === id);
      if (e)
        return {
          title: e.subject + " · " + e.grade,
          content: (
            <Facts
              title="Examination record"
              values={[
                ["Board", e.board],
                ["Grade", e.grade],
                ["Date & time", dateLabel(e.date) + " · " + e.time],
                ["Progress", <Badge key="status" value={e.status} />],
                ["Result or progress notes", e.notes || "No notes recorded."],
              ]}
            />
          ),
        };
      break;
    }
    case "fees": {
      const f = d.fees.find((f) => f.id === id);
      if (f)
        return {
          title: f.name,
          content: (
            <>
              <Facts
                title="Fee details"
                values={[
                  ["Due date", dateLabel(f.due)],
                  ["Billed", money(f.amount)],
                  ["Paid", money(f.amount - f.balance)],
                  ["Balance", money(f.balance)],
                  ["Status", <Badge key="status" value={f.status} />],
                ]}
              />
              <PaymentHistory
                payments={d.payments.filter((p) => p.feeId === id)}
              />
            </>
          ),
        };
      break;
    }
    case "receipts": {
      const p = d.payments.find((p) => p.id === id);
      if (p)
        return {
          title: "Payment receipt",
          content: (
            <Facts
              title={p.feeName}
              values={[
                ["School", school],
                ["Received for", person],
                ["Payment date", dateLabel(p.date)],
                ["Amount received", money(p.amount)],
                ["Method", p.method],
                ["Reference", p.reference || "—"],
                ["Receipt ID", p.id],
              ]}
            >
              <div className="profile-actions">
                <a className="secondary" href={recordLink("fees", p.feeId)}>
                  View fee statement <ArrowRight size={14} />
                </a>
              </div>
            </Facts>
          ),
        };
      break;
    }
    case "messages": {
      const m = d.messages.find((m) => m.id === id);
      if (m)
        return {
          title: m.kind,
          content: (
            <section className="panel">
              <h2>{school}</h2>
              <small>{dateLabel(m.date)}</small>
              <p className="student-message">{m.body}</p>
            </section>
          ),
        };
      break;
    }
  }
}
