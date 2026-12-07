import {
  dateLabel,
  demoDate,
  locked,
  money,
  newId,
  seedSchools,
} from "../school-data";

export type Course = {
  id: string;
  name: string;
  instrument: string;
  level: string;
  tuition: number;
};
export type Student = {
  id: string;
  name: string;
  email: string;
  contact: string;
  phone: string;
  status: string;
  courseIds: string[];
};
export type Teacher = {
  id: string;
  name: string;
  email: string;
  instrument: string;
  days: string[];
  start: string;
  end: string;
};
export type Lesson = {
  id: string;
  name: string;
  courseId: string;
  teacherId: string;
  date: string;
  start: string;
  end: string;
  room: string;
  status: string;
};
export type Board = { id: string; name: string };
export type Exam = {
  id: string;
  studentId: string;
  boardId: string;
  subject: string;
  grade: string;
  date: string;
  time: string;
  status: string;
  notes: string;
};
export type Fee = {
  id: string;
  studentId: string;
  name: string;
  due: string;
  amount: number;
};
export type Entry = {
  id: string;
  kind: "Fee payment" | "Other income" | "Expense";
  feeId: string;
  name: string;
  amount: number;
  date: string;
  method: string;
  reference: string;
};
export type Notice = {
  id: string;
  kind: string;
  recipient: string;
  recipientId?: string;
  body: string;
  key: string;
  date: string;
};
export type Campus = {
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  lessons: Lesson[];
  boards: Board[];
  exams: Exam[];
  fees: Fee[];
  entries: Entry[];
  messages: Notice[];
  automation: { fees: boolean; receipts: boolean; exams: boolean };
};
export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const weekEnd = "2026-12-13";
export const rowGroups = [
  "students",
  "teachers",
  "courses",
  "lessons",
  "boards",
  "exams",
  "fees",
  "entries",
  "messages",
] as const;
export type Group = (typeof rowGroups)[number];
export type Row = Campus[Group][number];
export type EditorKind = Group | "payment";
export type Launch = {
  kind: EditorKind;
  original?: Row;
  studentId?: string;
  feeId?: string;
  courseId?: string;
};
export const examStates = [
  "Registered",
  "Preparing",
  "Result pending",
  "Passed",
  "Not passed",
  "Withdrawn",
];
const amounts = (n: number) => Math.round(n * 100) / 100;
export const duration = (lesson: Lesson) =>
  minutes(lesson.end) - minutes(lesson.start);
export function minutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
export const schoolWeek = (l: Lesson) =>
  l.status !== "Cancelled" && l.date >= demoDate && l.date <= weekEnd;
export const lessonOrder = (a: Lesson, b: Lesson) =>
  (a.date + a.start).localeCompare(b.date + b.start);
const paymentTotals = new WeakMap<Entry[], Map<string, number>>();
export function feeBalance(s: Campus, f: Fee) {
  let paid = paymentTotals.get(s.entries);
  if (!paid) {
    paid = new Map();
    for (const entry of s.entries)
      if (entry.kind === "Fee payment")
        paid.set(entry.feeId, (paid.get(entry.feeId) ?? 0) + entry.amount);
    paymentTotals.set(s.entries, paid);
  }
  return amounts(f.amount - (paid.get(f.id) ?? 0));
}
export function feeStatus(s: Campus, f: Fee) {
  const balance = feeBalance(s, f);
  return balance <= 0
    ? "Paid"
    : f.due < demoDate
      ? "Overdue"
      : balance < f.amount
        ? "Part paid"
        : "Pending";
}
export function totals(entries: Entry[]) {
  let income = 0,
    expense = 0;
  for (const e of entries) {
    if (e.kind === "Expense") expense += e.amount;
    else income += e.amount;
  }
  return {
    income: amounts(income),
    expense: amounts(expense),
    net: amounts(income - expense),
  };
}
export function feeMessage(s: Campus, fee: Fee, schoolName: string) {
  const student = s.students.find((r) => r.id === fee.studentId)!;
  return `Hello ${student.contact || student.name}, ${money(feeBalance(s, fee))} is outstanding for ${student.name}’s ${fee.name} at ${schoolName}. The due date is ${dateLabel(fee.due)}.`;
}
const first = [
  "Anjali",
  "Rohan",
  "Meera",
  "Kabir",
  "Diya",
  "Nikhil",
  "Isha",
  "Dev",
  "Tara",
  "Veena",
  "Arjun",
  "Maya",
  "Leela",
  "Kiran",
  "Sam",
  "Nila",
  "Ravi",
  "Sara",
  "Ira",
  "Neel",
  "Uma",
  "Vikram",
  "Lina",
  "Amal",
  "Asha",
  "Jo",
  "Riya",
  "Raj",
  "Laya",
  "Aria",
];
const last = [
  "Menon",
  "Das",
  "Nair",
  "Shah",
  "Rajan",
  "Varma",
  "Rao",
  "Kumar",
  "Iyer",
  "Roy",
  "Thomas",
  "Mathew",
  "Ali",
  "Joseph",
];
const examples: Course[] = [
  {
    id: "c1",
    name: "Grade 3 Piano",
    instrument: "Piano",
    level: "Grade 3",
    tuition: 1800,
  },
  {
    id: "c2",
    name: "Acoustic Guitar",
    instrument: "Guitar",
    level: "Foundation",
    tuition: 1500,
  },
  {
    id: "c3",
    name: "Carnatic Vocal",
    instrument: "Voice",
    level: "Intermediate",
    tuition: 2000,
  },
  {
    id: "c4",
    name: "Junior Violin",
    instrument: "Violin",
    level: "Grade 1",
    tuition: 1600,
  },
];
function seed(id: string): Campus {
  const schoolIndex = seedSchools.findIndex((s) => s.id === id);
  const s: Campus = {
    students: [],
    teachers: [],
    courses: [],
    lessons: [],
    boards: ["ABRSM", "Trinity College London", "Rockschool"].map(
      (name, i) => ({ id: "b" + i, name }),
    ),
    exams: [],
    fees: [],
    entries: [],
    messages: [],
    automation: { fees: true, receipts: true, exams: true },
  };
  if (schoolIndex < 0) return s;
  s.courses = examples.map((c) => ({ ...c }));
  s.teachers = ["Arun Kumar", "Rhea Fernandes", "Vani Nair", "Ishaan Rao"].map(
    (name, i) => ({
      id: "t" + i,
      name,
      email: "teacher" + (i + 1) + "@music.example",
      instrument: examples[i].instrument,
      days: weekdays.slice(0, 6),
      start: "08:00",
      end: "20:00",
    }),
  );
  s.students = Array.from(
    { length: seedSchools[schoolIndex].students },
    (_, i) => {
      const j = (i + schoolIndex * 11) % (first.length * last.length);
      const name =
        first[j % first.length] +
        " " +
        last[(j + Math.floor(j / first.length)) % last.length];
      return {
        id: "s" + (i + 1),
        name,
        email: "student" + (i + 1) + "@music.example",
        contact: "",
        phone: "",
        status: "Active",
        courseIds: [examples[i % 4].id],
      };
    },
  );
  for (let d = 0; d < 6; d++)
    for (let c = 0; c < 4; c++) {
      const day = String(7 + d).padStart(2, "0");
      s.lessons.push({
        id: "l" + d + c,
        name: examples[c].name + " workshop",
        courseId: examples[c].id,
        teacherId: "t" + c,
        date: "2026-12-" + day,
        start: ["09:00", "11:00", "14:00", "16:00"][c],
        end: ["10:00", "12:00", "15:00", "17:00"][c],
        room: ["Piano studio", "Studio B", "Vocal room", "Studio A"][c],
        status: "Scheduled",
      });
    }
  s.students.forEach((student, i) => {
    const fee = {
      id: "f" + i,
      studentId: student.id,
      name: "December tuition",
      amount: examples[i % 4].tuition,
      due: i % 5 === 0 ? "2026-12-05" : "2026-12-12",
    };
    s.fees.push(fee);
    if (i % 5 !== 0 && i % 7 !== 0)
      s.entries.push({
        id: "p" + i,
        kind: "Fee payment",
        feeId: fee.id,
        name: fee.name,
        amount: fee.amount,
        date: "2026-12-0" + (1 + (i % 7)),
        method: i % 3 === 0 ? "Bank transfer" : "UPI",
        reference: "DEC-" + (1001 + i),
      });
  });
  for (let m = 7; m <= 12; m++) {
    const month = "2026-" + String(m).padStart(2, "0");
    if (m < 12) {
      const dueLabel = dateLabel(month + "-01").split(" ")[1] + " tuition";
      for (
        let i = 0;
        i < Math.floor(s.students.length * (0.35 + (m - 7) * 0.09));
        i++
      ) {
        const fee = {
          id: "f" + m + "-" + i,
          studentId: s.students[i].id,
          name: dueLabel,
          amount: examples[i % 4].tuition,
          due: month + "-07",
        };
        s.fees.push(fee);
        s.entries.push({
          id: "p" + m + "-" + i,
          kind: "Fee payment",
          feeId: fee.id,
          name: fee.name,
          amount: fee.amount,
          date: month + "-05",
          method: "UPI",
          reference: "",
        });
      }
    }
    s.entries.push({
      id: "x" + m,
      kind: "Expense",
      feeId: "",
      name: "Studio rent & utilities",
      date: month + "-02",
      amount: 18000 + 450 * m,
      method: "Bank transfer",
      reference: "",
    });
  }
  s.exams = s.students.slice(0, 6).map((st, i) => ({
    id: "e" + i,
    studentId: st.id,
    boardId: s.boards[i % 3].id,
    subject: examples[i % 4].instrument,
    grade: i % 2 ? "Grade 1" : "Grade 3",
    date: "2026-12-" + (12 + i),
    time: i % 2 ? "14:00" : "10:00",
    status: i % 2 ? "Preparing" : "Registered",
    notes: "",
  }));
  return s;
}
type Changes = Partial<{ [K in Group]: Campus[K] }> & {
  automation?: Campus["automation"];
};
const cache = new Map<
  string,
  { base: Campus; raw: string | null; data: Campus }
>();
const localKey = (id: string) => "unichord.campus.v1." + id;
export function baseCampus(id: string) {
  if (!cache.has(id)) {
    const base = seed(id);
    cache.set(id, { base, raw: null, data: base });
  }
  return cache.get(id)!.base;
}
function merge<T extends { id: string }>(base: T[], edits: T[]): T[] {
  const updates = new Map(edits.map((row) => [row.id, row]));
  const known = new Set(base.map((row) => row.id));
  return [
    ...edits.filter((row) => !known.has(row.id)),
    ...base.map((row) => updates.get(row.id) ?? row),
  ];
}
function loadCampus(id: string) {
  const base = baseCampus(id);
  const cached = cache.get(id)!;
  const raw = localStorage.getItem(localKey(id));
  if (cached.raw === raw) return cached.data;
  const changes: Changes = raw ? JSON.parse(raw) : {};
  const data = { ...base, automation: changes.automation ?? base.automation };
  function apply<K extends Group>(key: K) {
    if (changes[key])
      data[key] = merge<Row>(base[key], changes[key]!) as Campus[K];
  }
  rowGroups.forEach(apply);
  cache.set(id, { base, raw, data });
  return data;
}
export function readCampus(id: string) {
  try {
    return loadCampus(id);
  } catch {
    return baseCampus(id);
  }
}
export function subscribeCampus(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener("unichord:campus", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("unichord:campus", fn);
  };
}
export function updateCampus(id: string, apply: (data: Campus) => Campus) {
  return locked(() => {
    const current = loadCampus(id),
      data = apply(current);
    if (data === current) return;
    const base = baseCampus(id);
    const changes: Changes = { automation: data.automation };
    function delta<K extends Group>(key: K) {
      const originals = new Map<string, Row>(
        base[key].map((row) => [row.id, row]),
      );
      const edits: Row[] = data[key].filter(
        (row) => originals.get(row.id) !== row,
      );
      if (edits.length) changes[key] = edits as Campus[K];
    }
    rowGroups.forEach(delta);
    const raw = JSON.stringify(changes);
    localStorage.setItem(localKey(id), raw);
    cache.set(id, { base, raw, data });
    window.dispatchEvent(new Event("unichord:campus"));
  });
}
function notice(
  s: Campus,
  kind: string,
  recipient: string,
  recipientId: string,
  body: string,
  key: string,
): Campus {
  if (s.messages.some((m) => m.key === key)) return s;
  return {
    ...s,
    messages: [
      {
        id: newId("MSG"),
        kind,
        recipient,
        recipientId,
        body,
        key,
        date: demoDate,
      },
      ...s.messages,
    ],
  };
}
export function queueDues(s: Campus, schoolName: string, feeId?: string) {
  if (!feeId && !s.automation.fees) return s;
  let result = s;
  for (const f of s.fees) {
    if ((feeId ? f.id !== feeId : f.due >= demoDate) || feeBalance(s, f) <= 0)
      continue;
    const recipient = s.students.find((st) => st.id === f.studentId)!;
    result = notice(
      result,
      "Fee reminder",
      recipient.name,
      recipient.id,
      feeMessage(s, f, schoolName),
      "due:" + f.id + ":" + feeBalance(s, f) + ":" + demoDate,
    );
  }
  return result;
}
export type Draft = Record<string, string>;
export const unpack = (v: string | undefined) =>
  v ? v.split("|").filter(Boolean) : [];
const need = (v: string | undefined, label: string) => {
  if (!v?.trim()) throw new Error("Enter " + label + ".");
  return v.trim();
};
const cash = (v: string) => {
  const n = Number(v);
  if (
    !Number.isFinite(n) ||
    n <= 0 ||
    !/^\d+(?:\.\d{1,2})?$/.test(v) ||
    !Number.isSafeInteger(Math.round(n * 100))
  )
    throw new Error("Enter a positive amount with up to two decimal places.");
  return n;
};
const existing = <T extends { id: string }>(
  rows: T[],
  id: string,
  label: string,
) => {
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error("Choose " + label + ".");
  return row;
};
function timeRange(a: string, b: string) {
  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(a) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(b) ||
    a >= b
  )
    throw new Error("End time must be later than start time.");
}
function validDay(value: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    throw new Error("Choose a valid date.");
  return value;
}
function available(t: Teacher, l: Lesson) {
  return (
    t.days.includes(
      weekdays[(new Date(l.date + "T12:00:00Z").getUTCDay() + 6) % 7],
    ) &&
    t.start <= l.start &&
    t.end >= l.end
  );
}
const overlaps = (a: Lesson, b: Lesson) =>
  a.date === b.date && a.start < b.end && b.start < a.end;
export function saveDraft(
  s: Campus,
  launch: Launch,
  d: Draft,
  id: string,
  schoolName: string,
): Campus {
  const { kind, original } = launch;
  const group = kind === "payment" ? "entries" : kind;
  const current: Row | undefined = s[group].find((row) => row.id === id);
  if (JSON.stringify(current) !== JSON.stringify(original))
    throw new Error(
      "This record changed. Reopen it to use the latest details.",
    );
  let next = s;
  let row: Row;
  switch (kind) {
    case "courses":
      row = {
        id,
        name: need(d.name, "a course name"),
        instrument: need(d.instrument, "an instrument or discipline"),
        level: need(d.level, "a level"),
        tuition: cash(d.tuition),
      };
      break;
    case "students": {
      const courseIds = unpack(d.courseIds);
      courseIds.forEach((c) => existing(s.courses, c, "an available course"));
      const lessons = s.lessons.filter(
        (l) =>
          l.status === "Scheduled" &&
          l.date >= demoDate &&
          courseIds.includes(l.courseId),
      );
      if (
        d.status === "Active" &&
        lessons.some((l, i) =>
          lessons.slice(i + 1).some((other) => overlaps(l, other)),
        )
      )
        throw new Error("The enrolled courses have overlapping classes.");
      row = {
        id,
        name: need(d.name, "a student name"),
        email: d.email.trim(),
        contact: d.contact.trim(),
        phone: d.phone.trim(),
        status: d.status,
        courseIds,
      };
      break;
    }
    case "teachers": {
      timeRange(d.start, d.end);
      const days = unpack(d.days);
      if (!days.length) throw new Error("Choose at least one available day.");
      const teacher = {
        id,
        name: need(d.name, "a teacher name"),
        email: d.email.trim(),
        instrument: need(d.instrument, "a discipline"),
        start: d.start,
        end: d.end,
        days,
      };
      if (
        s.lessons.some(
          (l) =>
            l.teacherId === id &&
            l.status === "Scheduled" &&
            l.date >= demoDate &&
            !available(teacher, l),
        )
      )
        throw new Error(
          "Reschedule assigned classes before changing these availability hours.",
        );
      row = teacher;
      break;
    }
    case "lessons": {
      const course = existing(s.courses, d.courseId, "a course");
      const teacher = existing(s.teachers, d.teacherId, "a teacher");
      timeRange(d.start, d.end);
      const lesson = {
        id,
        name: need(d.name, "a class name"),
        courseId: course.id,
        teacherId: teacher.id,
        date: validDay(d.date),
        start: d.start,
        end: d.end,
        room: need(d.room, "a room"),
        status: d.status,
      };
      if (lesson.status !== "Cancelled") {
        if (!available(teacher, lesson))
          throw new Error(
            "The class falls outside the teacher’s availability.",
          );
        const collision = s.lessons.find(
          (l) =>
            l.id !== id &&
            l.status !== "Cancelled" &&
            overlaps(l, lesson) &&
            (l.teacherId === teacher.id ||
              l.courseId === course.id ||
              l.room.toLowerCase() === lesson.room.toLowerCase() ||
              s.students.some(
                (st) =>
                  st.status === "Active" &&
                  st.courseIds.includes(l.courseId) &&
                  st.courseIds.includes(course.id),
              )),
        );
        if (collision)
          throw new Error(
            "This time overlaps " +
              collision.name +
              ". Choose another slot or room.",
          );
      }
      row = lesson;
      break;
    }
    case "boards": {
      const name = need(d.name, "a board name");
      if (
        s.boards.some(
          (b) => b.id !== id && b.name.toLowerCase() === name.toLowerCase(),
        )
      )
        throw new Error("This board already exists.");
      row = { id, name };
      break;
    }
    case "exams": {
      const student = existing(s.students, d.studentId, "a student");
      const board = existing(s.boards, d.boardId, "an examination board");
      const exam = {
        id,
        studentId: student.id,
        boardId: board.id,
        subject: need(d.subject, "a subject"),
        grade: need(d.grade, "a grade"),
        date: validDay(d.date),
        time: need(d.time, "an exam time"),
        status: d.status,
        notes: d.notes.trim(),
      };
      if (
        s.exams.some(
          (e) =>
            e.id !== id &&
            e.studentId === student.id &&
            e.date === exam.date &&
            e.time === exam.time &&
            e.status !== "Withdrawn" &&
            exam.status !== "Withdrawn",
        )
      )
        throw new Error(
          "The student is already registered for an exam at that time.",
        );
      if (
        s.automation.exams &&
        (!original || JSON.stringify(original) !== JSON.stringify(exam))
      )
        next = notice(
          s,
          "Exam update",
          student.name,
          student.id,
          `${student.name} · ${board.name} ${exam.subject}, ${exam.grade}. ${dateLabel(exam.date)} at ${exam.time}. Status: ${exam.status}.`,
          newId("EXAM"),
        );
      row = exam;
      break;
    }
    case "fees": {
      const student = existing(s.students, d.studentId, "a student");
      row = {
        id,
        studentId: student.id,
        name: need(d.name, "a fee description"),
        amount: cash(d.amount),
        due: validDay(d.due),
      };
      break;
    }
    case "payment":
    case "entries": {
      const date = validDay(d.date);
      if (date > demoDate)
        throw new Error(
          "Use a payment date on or before " + dateLabel(demoDate) + ".",
        );
      const amount = cash(d.amount),
        reference = d.reference.trim();
      const f =
        kind === "payment"
          ? existing(s.fees, d.feeId, "an outstanding fee")
          : null;
      if (f && amount > feeBalance(s, f))
        throw new Error("The payment exceeds the outstanding balance.");
      if (
        reference &&
        s.entries.some(
          (e) => e.reference.toLowerCase() === reference.toLowerCase(),
        )
      )
        throw new Error(
          "This payment reference already exists in the school ledger.",
        );
      const entry: Entry = {
        id,
        kind: f
          ? "Fee payment"
          : d.kind === "Expense"
            ? "Expense"
            : "Other income",
        feeId: f?.id ?? "",
        date,
        amount,
        reference,
        method: d.method,
        name: f?.name ?? need(d.name, "a description"),
      };
      if (f && s.automation.receipts) {
        const student = existing(s.students, f.studentId, "a student");
        next = notice(
          s,
          "Fee receipt",
          student.name,
          student.id,
          `Received ${money(amount)} for ${student.name}’s ${f.name} at ${schoolName}. Balance: ${money(feeBalance(s, f) - amount)}.`,
          "receipt:" + id,
        );
      }
      row = entry;
      break;
    }
    case "messages": {
      const recipient =
        d.recipient === "all"
          ? "All active students"
          : existing(s.students, d.recipient, "a recipient").name;
      row = {
        id,
        kind: "Announcement",
        recipient,
        recipientId: d.recipient,
        body: need(d.body, "a message"),
        key: id,
        date: demoDate,
      };
      break;
    }
  }
  const rows: Row[] = next[group];
  return { ...next, [group]: [row, ...rows.filter((r) => r.id !== id)] };
}
