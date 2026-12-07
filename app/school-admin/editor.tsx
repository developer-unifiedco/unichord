"use client";
import { useState } from "react";
import { Choice, Modal } from "../controls";
import {
  dateLabel,
  demoDate,
  errorMessage,
  money,
  newId,
  paymentMethods,
  type School,
} from "../school-data";
import {
  examStates,
  feeBalance,
  saveDraft,
  unpack,
  updateCampus,
  weekdays,
  type Campus,
  type Draft,
  type Launch,
} from "./records";

const nouns = {
  students: "student",
  teachers: "teacher",
  courses: "course",
  lessons: "class",
  boards: "exam board",
  exams: "exam registration",
  fees: "fee",
  entries: "ledger entry",
  payment: "payment",
  messages: "announcement",
};
const actions = {
  students: "Add student",
  teachers: "Add teacher",
  courses: "Add course",
  lessons: "Schedule class",
  boards: "Add exam board",
  exams: "Register for exam",
  fees: "Issue fee",
  entries: "Add ledger entry",
  payment: "Record payment",
  messages: "Compose announcement",
};
type Field = {
  key: string;
  label: string;
  type?: string;
  options?: readonly string[];
  labelOf?: (value: string) => string;
  optional?: boolean;
  multi?: boolean;
};
function fields(s: Campus, l: Launch): Field[] {
  const options = (
    key: string,
    label: string,
    records: { id: string; name: string }[],
    multi = false,
  ): Field => {
    const labels = new Map(records.map((r) => [r.id, r.name]));
    return {
      key,
      label,
      options: [...labels.keys()],
      labelOf: (id) => labels.get(id) ?? "Choose " + label.toLowerCase(),
      multi,
    };
  };
  const field = (
    key: string,
    label: string,
    type = "text",
    optional = false,
  ) => ({ key, label, type, optional });
  const pick = (
    key: string,
    label: string,
    items: readonly string[],
  ): Field => ({ key, label, options: items });
  const student = options("studentId", "Student", s.students);
  const date = field("date", "Date", "date"),
    start = field("start", "Start time", "time"),
    end = field("end", "End time", "time"),
    amount = field("amount", "Amount (₹)", "number");
  const tender = [
    amount,
    date,
    pick("method", "Payment method", paymentMethods),
    field("reference", "Reference (optional)", "text", true),
  ];
  switch (l.kind) {
    case "students":
      return [
        field("name", "Student name"),
        field("email", "Email (optional)", "email", true),
        field("contact", "Parent or guardian (optional)", "text", true),
        field("phone", "Contact number (optional)", "tel", true),
        pick("status", "Enrollment status", ["Active", "Inactive"]),
        options("courseIds", "Courses", s.courses, true),
      ];
    case "teachers":
      return [
        field("name", "Teacher name"),
        field("instrument", "Teaching discipline"),
        field("email", "Email (optional)", "email", true),
        { ...pick("days", "Available days", weekdays), multi: true },
        start,
        end,
      ];
    case "courses":
      return [
        field("name", "Course name"),
        field("instrument", "Instrument or discipline"),
        field("level", "Level"),
        field("tuition", "Monthly tuition (₹)", "number"),
      ];
    case "lessons":
      return [
        field("name", "Class name"),
        options("courseId", "Course", s.courses),
        options("teacherId", "Teacher", s.teachers),
        date,
        start,
        end,
        field("room", "Room"),
        pick("status", "Class status", ["Scheduled", "Completed", "Cancelled"]),
      ];
    case "boards":
      return [field("name", "Board name")];
    case "exams":
      return [
        student,
        options("boardId", "Exam board", s.boards),
        field("subject", "Subject"),
        field("grade", "Grade"),
        date,
        field("time", "Exam time", "time"),
        pick("status", "Exam progress", examStates),
        field("notes", "Result or progress notes (optional)", "textarea", true),
      ];
    case "fees":
      return [
        student,
        field("name", "Fee description"),
        amount,
        field("due", "Due date", "date"),
      ];
    case "payment":
      return [
        options(
          "feeId",
          "Outstanding fee",
          s.fees
            .filter((f) => feeBalance(s, f) > 0)
            .map((f) => ({
              id: f.id,
              name: [
                s.students.find((st) => st.id === f.studentId)?.name,
                f.name,
                dateLabel(f.due),
                money(feeBalance(s, f)),
              ].join(" · "),
            })),
        ),
        ...tender,
      ];
    case "entries":
      return [
        pick("kind", "Entry type", ["Expense", "Other income"]),
        field("name", "Description"),
        ...tender,
      ];
    case "messages":
      return [
        options("recipient", "Recipient", [
          { id: "all", name: "All active students" },
          ...s.students,
        ]),
        field("body", "Message", "textarea"),
      ];
  }
}
export function Editor({
  s,
  school,
  launch,
  close,
  done,
}: {
  s: Campus;
  school: School;
  launch: Launch;
  close: () => void;
  done: (text: string) => void;
}) {
  const [id] = useState(() => launch.original?.id ?? newId("SC"));
  const [draft, set] = useState<Draft>(() => {
    const d: Draft = {
      date: demoDate,
      due: demoDate,
      start: "09:00",
      end: launch.kind === "teachers" ? "18:00" : "10:00",
      time: "10:00",
      method: "UPI",
      reference: "",
      email: "",
      contact: "",
      phone: "",
      notes: "",
      courseIds: "",
      days: "Mon|Tue|Wed|Thu|Fri",
      studentId: launch.studentId ?? "",
      feeId: launch.feeId ?? "",
      courseId: launch.courseId ?? "",
      kind: "Expense",
      recipient: "all",
      status:
        launch.kind === "students"
          ? "Active"
          : launch.kind === "lessons"
            ? "Scheduled"
            : "Registered",
    };
    if (launch.original)
      for (const [k, v] of Object.entries(launch.original))
        d[k] = Array.isArray(v) ? v.join("|") : String(v);
    if (launch.feeId) {
      const f = s.fees.find((f) => f.id === launch.feeId);
      if (f) d.amount = String(feeBalance(s, f));
    }
    return d;
  });
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const title = launch.original
    ? "Edit " + nouns[launch.kind]
    : actions[launch.kind];
  const config = fields(s, launch);
  function change(key: string, value: string) {
    const next = { ...draft, [key]: value };
    if (key === "feeId") {
      const f = s.fees.find((f) => f.id === value);
      if (f) next.amount = String(feeBalance(s, f));
    }
    if (key === "studentId" && launch.kind === "fees" && !draft.amount) {
      const student = s.students.find((r) => r.id === value);
      const tuition = s.courses
        .filter((r) => student?.courseIds.includes(r.id))
        .reduce((n, c) => n + c.tuition, 0);
      if (tuition) next.amount = String(tuition);
    }
    set(next);
  }
  return (
    <Modal title={title} close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setBusy(true);
          try {
            await updateCampus(school.id, (data) =>
              saveDraft(data, launch, draft, id, school.name),
            );
            done(
              launch.kind === "messages"
                ? "Announcement added to the local outbox."
                : nouns[launch.kind][0].toUpperCase() +
                    nouns[launch.kind].slice(1) +
                    " saved.",
            );
          } catch (e) {
            setError(errorMessage(e));
            setBusy(false);
          }
        }}
      >
        {config.map((f) => {
          const value = draft[f.key] ?? "";
          if (f.options) {
            const selected = unpack(value),
              items = f.multi
                ? f.options.filter((v) => !selected.includes(v))
                : f.options;
            const labelOf = (v: string) =>
              v ? (f.labelOf?.(v) ?? v) : "Choose " + f.label.toLowerCase();
            return (
              <div className="field" key={f.key}>
                <span>{f.label}</span>
                {f.multi && (
                  <div className="campus-chips">
                    {selected.map((v) => (
                      <button
                        key={v}
                        type="button"
                        className="secondary"
                        aria-label={"Remove " + labelOf(v)}
                        onClick={() =>
                          change(
                            f.key,
                            selected.filter((x) => x !== v).join("|"),
                          )
                        }
                      >
                        {labelOf(v)} ×
                      </button>
                    ))}
                  </div>
                )}
                {!!items.length && (
                  <Choice
                    label={f.label}
                    value={f.multi ? "" : value}
                    items={items}
                    searchable={Boolean(f.labelOf) || items.length > 7}
                    getLabel={labelOf}
                    onChange={(v) =>
                      change(f.key, f.multi ? [...selected, v].join("|") : v)
                    }
                  />
                )}
                {!items.length && !f.multi && (
                  <small>
                    {f.key === "feeId"
                      ? "There are no outstanding fees."
                      : f.key === "boardId"
                        ? "Add an exam board first."
                        : "Add a " + f.label.toLowerCase() + " first."}
                  </small>
                )}
                {!items.length && f.multi && !selected.length && (
                  <small>Courses can be added after enrollment.</small>
                )}
              </div>
            );
          }
          return (
            <label key={f.key}>
              {f.label}
              {f.type === "textarea" ? (
                <textarea
                  required={!f.optional}
                  maxLength={1200}
                  value={value}
                  onChange={(e) => change(f.key, e.target.value)}
                />
              ) : (
                <input
                  type={f.type}
                  name={f.key}
                  value={value}
                  required={!f.optional}
                  maxLength={120}
                  min={f.type === "number" ? "0.01" : undefined}
                  step={f.type === "number" ? "0.01" : undefined}
                  onChange={(e) => change(f.key, e.target.value)}
                />
              )}
            </label>
          );
        })}
        {error && <p role="alert">{error}</p>}
        <button
          className="primary"
          disabled={
            busy ||
            config.some((f) => f.options && !f.options.length && !f.multi)
          }
        >
          {busy
            ? "Saving…"
            : launch.original
              ? "Save changes"
              : launch.kind === "messages"
                ? "Add to outbox"
                : title}
        </button>
      </form>
    </Modal>
  );
}
