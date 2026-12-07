"use client";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Modal } from "../controls";
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  Clock3,
  GraduationCap,
  LayoutGrid,
  Music2,
  Search,
} from "../icons";
import { dateLabel, demoDate, type School } from "../school-data";
import { type Campus, type Teacher } from "../school-admin/records";
import { WorkspaceChrome } from "../workspace-chrome";
import {
  useCampusWorkspace,
  useWorkspaceRoute,
  AppearanceButtons,
} from "../role-workspace";
import { assignments } from "./teaching";
import {
  Availability,
  ClassDetail,
  ClassList,
  EditAvailability,
  StudentList,
  StudentView,
  TeacherOverview,
  WeeklyTimetable,
  WorkingHours,
} from "./views";
import "../school-admin/workspace.css";
import "./teacher.css";

const sections = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "timetable", label: "Timetable", icon: CalendarDays },
  { id: "classes", label: "Assigned classes", icon: Music2 },
  { id: "students", label: "My students", icon: GraduationCap },
  { id: "hours", label: "Working hours", icon: Clock3 },
  { id: "availability", label: "Availability", icon: CalendarClock },
] as const;
type Overlay =
  | "search"
  | "profile"
  | "help"
  | { lessonId: string }
  | { availability: Teacher }
  | null;
export default function TeacherWorkspace({
  schoolId,
  teacherId,
}: {
  schoolId: string;
  teacherId?: string;
}) {
  const { school, campus, mounted } = useCampusWorkspace(schoolId);
  const teacher =
    teacherId === undefined
      ? campus.teachers[0]
      : campus.teachers.find((t) => t.id === teacherId);
  if (!school || !teacher)
    return (
      <main className="panel campus-missing">
        <h1>
          {mounted
            ? "Teacher workspace unavailable"
            : "Opening teacher workspace…"}
        </h1>
        {mounted && (
          <Link
            className="secondary"
            href={
              school
                ? "/school-admin?school=" +
                  encodeURIComponent(schoolId) +
                  "#teachers"
                : "/#schools"
            }
          >
            {school
              ? "Open the school’s teacher directory"
              : "Open school directory"}
          </Link>
        )}
      </main>
    );
  return (
    <Workspace
      key={school.id + "/" + teacher.id}
      school={school}
      teacher={teacher}
      campus={campus}
    />
  );
}
function Workspace({
  school,
  teacher,
  campus,
}: {
  school: School;
  teacher: Teacher;
  campus: Campus;
}) {
  const data = useMemo(
    () => assignments(campus, teacher.id),
    [campus, teacher.id],
  );
  const hash = useWorkspaceRoute(),
    [section, id] = hash.split("/");
  const active =
    sections.find(
      (s) => s.id === (section === "roster" ? "classes" : section),
    ) ?? sections[0];
  const [overlay, setOverlay] = useState<Overlay>(null),
    [query, setQuery] = useState(""),
    [message, setMessage] = useState(""),
    [theme, setTheme] = useState("light");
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
  }, [hash]);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(""), 3200);
      return () => clearTimeout(timer);
    }
  }, [message]);
  const student =
    section === "students" && id
      ? data.students.find((st) => st.id === id)
      : undefined;
  const roster =
    section === "roster"
      ? data.lessons.find((l) => l.id === id && l.status !== "Cancelled")
      : undefined;
  const missing =
    (section === "students" && id && !student) ||
    (section === "roster" && !roster);
  const lesson =
    overlay && typeof overlay === "object" && "lessonId" in overlay
      ? data.lessons.find((l) => l.id === overlay.lessonId)
      : undefined;
  const heading = missing
    ? "Record unavailable"
    : (student?.name ?? (roster ? roster.name + " roster" : active.label));
  const close = () => setOverlay(null),
    done = (text: string) => {
      close();
      setMessage(text);
    },
    open = (l: { id: string }) => setOverlay({ lessonId: l.id });
  const search = () => {
    setQuery("");
    setOverlay("search");
  };
  const themeButtons = (
    <AppearanceButtons theme={theme} setTheme={setTheme} notify={setMessage} />
  );
  const needle = query.trim().toLowerCase(),
    nav = sections.filter((s) => s.label.toLowerCase().includes(needle));
  const people = needle
      ? data.students
          .filter((st) => st.name.toLowerCase().includes(needle))
          .slice(0, 6)
      : [],
    classes = needle
      ? data.lessons
          .filter((l) =>
            (l.name + " " + l.date + " " + l.room)
              .toLowerCase()
              .includes(needle),
          )
          .slice(0, 6)
      : [];
  return (
    <div className="shell campus-shell teacher-shell">
      <WorkspaceChrome
        schoolName={school.name}
        person={teacher.name}
        role="Teacher"
        profileLabel="Teacher profile"
        workspace="Teacher workspace"
        active={active.id}
        sections={sections}
        themeButtons={themeButtons}
        search={search}
        help={() => setOverlay("help")}
        profile={() => setOverlay("profile")}
      />
      <main id="workspace" key={hash} tabIndex={-1}>
        {active.id === "overview" ? (
          <>
            <h1 className="sr-only">{teacher.name} teaching overview</h1>
            <TeacherOverview data={data} teacher={teacher} open={open} />
          </>
        ) : (
          <>
            {(id || section === "roster") && (
              <a className="back-link" href={"#" + active.id}>
                <ChevronLeft size={15} />
                {active.label}
              </a>
            )}
            <div className="page-heading">
              <h1>
                {heading.split(" ").map((w, i) => (
                  <span key={i} style={{ "--i": i } as CSSProperties}>
                    {w}{" "}
                  </span>
                ))}
              </h1>
            </div>
            <div className="workspace-stack">
              {missing ? (
                <p className="panel">
                  This record is outside your current assignments.
                </p>
              ) : roster ? (
                <StudentList
                  data={data}
                  students={data.students.filter((st) =>
                    st.courseIds.includes(roster.courseId),
                  )}
                />
              ) : student ? (
                <StudentView student={student} data={data} open={open} />
              ) : (
                <>
                  {active.id === "timetable" && (
                    <WeeklyTimetable data={data} open={open} />
                  )}
                  {active.id === "classes" && (
                    <ClassList data={data} open={open} />
                  )}
                  {active.id === "students" && <StudentList data={data} />}
                  {active.id === "hours" && <WorkingHours data={data} />}
                  {active.id === "availability" && (
                    <Availability
                      teacher={teacher}
                      edit={() => setOverlay({ availability: teacher })}
                    />
                  )}
                </>
              )}
            </div>
          </>
        )}
      </main>
      {overlay === "search" && (
        <Modal title="Teacher workspace" close={close}>
          <label className="search modal-search">
            <Search size={17} />
            <input
              autoFocus
              aria-label="Search your workspace"
              placeholder="Search classes, students and sections…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="results">
            {nav.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  close();
                  location.hash = id;
                }}
              >
                <Icon size={15} />
                {label}
                <ArrowRight size={15} />
              </button>
            ))}
            {classes.map((l) => (
              <button key={l.id} onClick={() => open(l)}>
                <span>
                  {l.name}
                  <small>
                    {dateLabel(l.date)} · {l.start}
                  </small>
                </span>
                <ArrowRight size={15} />
              </button>
            ))}
            {people.map((st) => (
              <button
                key={st.id}
                onClick={() => {
                  close();
                  location.hash = "students/" + st.id;
                }}
              >
                <span>
                  {st.name}
                  <small>Student</small>
                </span>
                <ArrowRight size={15} />
              </button>
            ))}
            {!nav.length && !people.length && !classes.length && (
              <p className="empty">No matches.</p>
            )}
          </div>
        </Modal>
      )}
      {overlay === "profile" && (
        <Modal title="Teacher profile" close={close}>
          <div className="info">
            <div>
              <b>{teacher.name}</b>
              <p>
                {teacher.instrument} · {school.name}
              </p>
              {teacher.email && <small>{teacher.email}</small>}
            </div>
            <div className="row">
              <span>Appearance</span>
              <div className="themes mobile-themes">{themeButtons}</div>
            </div>
            <Link
              className="secondary"
              href={
                "/school-admin?school=" +
                encodeURIComponent(school.id) +
                "#teachers/" +
                encodeURIComponent(teacher.id)
              }
            >
              Return to School Admin <ArrowRight size={14} />
            </Link>
          </div>
        </Modal>
      )}
      {overlay === "help" && (
        <Modal title="Teacher workspace" close={close}>
          <div className="info">
            <p>
              Class assignments and availability are shared with {school.name}{" "}
              in this browser. The demo calendar is set to {dateLabel(demoDate)}
              .
            </p>
          </div>
        </Modal>
      )}
      {overlay && typeof overlay === "object" && "availability" in overlay && (
        <EditAvailability
          schoolId={school.id}
          original={overlay.availability}
          close={close}
          done={() => done("Teaching availability saved.")}
        />
      )}
      {lesson && (
        <ClassDetail
          key={lesson.id}
          lesson={lesson}
          courseName={
            campus.courses.find((c) => c.id === lesson.courseId)?.name ?? "—"
          }
          enrolled={
            campus.students.filter(
              (st) =>
                st.status === "Active" &&
                st.courseIds.includes(lesson.courseId),
            ).length
          }
          schoolId={school.id}
          teacher={teacher}
          close={close}
          done={() => done("Class completed. Teaching hours updated.")}
        />
      )}
      <div role="status" className={message ? "toast" : "sr-only"}>
        {message}
      </div>
    </div>
  );
}
