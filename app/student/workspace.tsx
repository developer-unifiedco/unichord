"use client";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  AppearanceButtons,
  useCampusWorkspace,
  useWorkspaceRoute,
} from "../role-workspace";
import { WorkspaceChrome } from "../workspace-chrome";
import { Modal } from "../controls";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronLeft,
  CircleCheck,
  CreditCard,
  GraduationCap,
  LayoutGrid,
  Music2,
  Search,
} from "../icons";
import { dateLabel, demoDate, type School } from "../school-data";
import { baseCampus, type Campus, type Student } from "../school-admin/records";
import { studentRecords } from "./records";
import {
  Classes,
  ContactEditor,
  Courses,
  detailFor,
  Exams,
  Fees,
  Messages,
  Overview,
  Profile,
  recordLink,
} from "./views";
import "../school-admin/workspace.css";
import "./student.css";
const sections = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "classes", label: "My classes", icon: CalendarDays },
  { id: "courses", label: "My courses", icon: Music2 },
  { id: "exams", label: "Exams", icon: GraduationCap },
  { id: "fees", label: "Fees & payments", icon: CreditCard },
  { id: "messages", label: "Messages", icon: Bell },
  { id: "profile", label: "My profile", icon: CircleCheck },
] as const;
type Overlay = "search" | "account" | "help" | { original: Student } | null;
export default function StudentWorkspace({
  schoolId,
  studentId,
}: {
  schoolId: string;
  studentId?: string;
}) {
  const { school, campus, mounted } = useCampusWorkspace(schoolId);
  const initialId =
    studentId ?? baseCampus(schoolId).students[0]?.id ?? campus.students[0]?.id;
  if (school && initialId)
    return (
      <StudentSession
        key={JSON.stringify([schoolId, studentId])}
        initialId={initialId}
        school={school}
        campus={campus}
        mounted={mounted}
      />
    );
  return <Unavailable school={school} mounted={mounted} />;
}
function StudentSession({
  initialId,
  school,
  campus,
  mounted,
}: {
  initialId: string;
  school: School;
  campus: Campus;
  mounted: boolean;
}) {
  // Keep the same student open if another tab enrolls a new student.
  const [id] = useState(initialId);
  const student = campus.students.find((st) => st.id === id);
  return student ? (
    <Workspace school={school} student={student} campus={campus} />
  ) : (
    <Unavailable school={school} mounted={mounted} />
  );
}
function Unavailable({
  school,
  mounted,
}: {
  school?: School;
  mounted: boolean;
}) {
  return (
    <main className="panel campus-missing">
      <h1>
        {mounted
          ? "Student workspace unavailable"
          : "Opening student workspace…"}
      </h1>
      {mounted && (
        <Link
          className="secondary"
          href={
            school
              ? "/school-admin?school=" +
                encodeURIComponent(school.id) +
                "#students"
              : "/#schools"
          }
        >
          {school
            ? "Open the school’s student directory"
            : "Open school directory"}
        </Link>
      )}
    </main>
  );
}
function Workspace({
  school,
  student,
  campus,
}: {
  school: School;
  student: Student;
  campus: Campus;
}) {
  const data = useMemo(
    () => studentRecords(campus, student),
    [campus, student],
  );
  const route = useWorkspaceRoute(),
    [path, encoded] = route.split("/");
  let id = encoded ?? "";
  try {
    id = decodeURIComponent(id);
  } catch {
    /* An invalid URL cannot match a record. */
  }
  const active =
    sections.find((s) => s.id === (path === "receipts" ? "fees" : path)) ??
    sections[0];
  const detail = id
    ? detailFor(data, path, id, student.name, school.name)
    : undefined;
  const missing =
    (id && !detail) ||
    (!sections.some((s) => s.id === path) && path !== "receipts") ||
    (path === "receipts" && !id);
  const heading = missing
    ? "Record unavailable"
    : (detail?.title ?? active.label);
  const [overlay, setOverlay] = useState<Overlay>(null),
    [query, setQuery] = useState(""),
    [theme, setTheme] = useState("light"),
    [toast, notify] = useState("");
  const close = () => setOverlay(null),
    search = () => {
      setQuery("");
      setOverlay("search");
    };
  useEffect(() => {
    const sync = () =>
      setTheme(document.documentElement.dataset.theme ?? "light");
    sync();
    const key = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        setQuery("");
        setOverlay("search");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(""), 3200);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const themeButtons = (
    <AppearanceButtons theme={theme} setTheme={setTheme} notify={notify} />
  );
  const needle = query.trim().toLowerCase();
  const targets: { title: string; context: string; href: string }[] = sections
    .filter((s) => s.label.toLowerCase().includes(needle))
    .map((s) => ({ title: s.label, context: "", href: "#" + s.id }));
  if (overlay === "search" && needle) {
    const records = [
      ...data.courses.map((c) => ({
        title: c.name,
        context: "Course · " + c.instrument,
        href: recordLink("courses", c.id),
      })),
      ...data.lessons.map((l) => ({
        title: l.name,
        context: l.date + " · " + l.teacher,
        href: recordLink("classes", l.id),
      })),
      ...data.exams.map((e) => ({
        title: e.subject + " · " + e.grade,
        context: e.board + " · " + e.status,
        href: recordLink("exams", e.id),
      })),
      ...data.fees.map((f) => ({
        title: f.name,
        context: "Fee · " + f.due,
        href: recordLink("fees", f.id),
      })),
      ...data.payments.map((p) => ({
        title: p.feeName,
        context: "Receipt · " + p.date + " " + p.reference,
        href: recordLink("receipts", p.id),
      })),
      ...data.messages.map((m) => ({
        title: m.kind,
        context: m.body,
        href: recordLink("messages", m.id),
      })),
    ];
    targets.push(
      ...records
        .filter((r) =>
          (r.title + " " + r.context).toLowerCase().includes(needle),
        )
        .slice(0, 14),
    );
  }
  return (
    <div className="shell campus-shell student-shell">
      <WorkspaceChrome
        schoolName={school.name}
        person={student.name}
        role="Student"
        profileLabel="Student account"
        workspace="Student workspace"
        active={active.id}
        sections={sections}
        themeButtons={themeButtons}
        search={search}
        help={() => setOverlay("help")}
        profile={() => setOverlay("account")}
      />
      <main id="workspace" key={route} tabIndex={-1}>
        {active.id === "overview" && !missing ? (
          <>
            <h1 className="sr-only">{student.name} student overview</h1>
            <Overview data={data} />
          </>
        ) : (
          <>
            {(id || missing) && (
              <a className="back-link" href={"#" + active.id}>
                <ChevronLeft size={15} />
                {active.label}
              </a>
            )}
            <div className="page-heading">
              <h1>
                {heading.split(" ").map((word, i) => (
                  <span key={i} style={{ "--i": i } as CSSProperties}>
                    {word}{" "}
                  </span>
                ))}
              </h1>
            </div>
            <div className="workspace-stack">
              {missing ? (
                <p className="panel">
                  This record is unavailable in your workspace.
                </p>
              ) : detail ? (
                detail.content
              ) : (
                <>
                  {active.id === "classes" && (
                    <Classes lessons={data.lessons} />
                  )}
                  {active.id === "courses" && <Courses data={data} />}
                  {active.id === "exams" && <Exams data={data} />}
                  {active.id === "fees" && <Fees data={data} />}
                  {active.id === "messages" && <Messages data={data} />}
                  {active.id === "profile" && (
                    <Profile
                      student={student}
                      school={school.name}
                      courses={data.courses}
                      edit={() => setOverlay({ original: student })}
                    />
                  )}
                </>
              )}
            </div>
          </>
        )}
      </main>
      {overlay === "account" && (
        <Modal title="Student account" close={close}>
          <div className="info">
            <div>
              <b>{student.name}</b>
              <p>{school.name}</p>
            </div>
            <div className="row">
              <span>Appearance</span>
              <div className="themes mobile-themes">{themeButtons}</div>
            </div>
            <div className="profile-actions">
              <a className="primary" href="#profile" onClick={close}>
                My profile
              </a>
              <Link
                className="secondary"
                href={
                  "/school-admin?school=" +
                  encodeURIComponent(school.id) +
                  "#students/" +
                  encodeURIComponent(student.id)
                }
              >
                Return to School Admin <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </Modal>
      )}
      {overlay === "help" && (
        <Modal title="Student workspace" close={close}>
          <div className="info">
            <p>
              Your school manages enrollments, exams and fee records. Contact
              changes are saved in this browser and shared with {school.name}.
            </p>
            <small>Demo calendar · {dateLabel(demoDate)}</small>
          </div>
        </Modal>
      )}
      {overlay === "search" && (
        <Modal title="Student workspace" close={close}>
          <label className="search modal-search">
            <Search size={16} />
            <input
              autoFocus
              aria-label="Search your student workspace"
              placeholder="Search classes, exams, fees and more…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="results">
            {targets.map((t) => (
              <a key={t.href} href={t.href} onClick={close}>
                <span>
                  {t.title}
                  {t.context && <small>{t.context}</small>}
                </span>
                <ArrowRight size={15} />
              </a>
            ))}
            {targets.length === 0 && <p className="empty">No matches.</p>}
          </div>
        </Modal>
      )}
      {overlay && typeof overlay === "object" && (
        <ContactEditor
          schoolId={school.id}
          original={overlay.original}
          close={close}
          done={() => {
            close();
            notify("Contact details saved.");
          }}
        />
      )}
      <div role="status" className={toast ? "toast" : "sr-only"}>
        {toast}
      </div>
    </div>
  );
}
