"use client";
import { WorkspaceChrome } from "../workspace-chrome";
import Link from "next/link";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronLeft,
  CreditCard,
  GraduationCap,
  Headphones,
  IndianRupee,
  LayoutGrid,
  Moon,
  Music2,
  Plus,
  Search,
  Sun,
} from "../icons";
import { Modal } from "../controls";
import {
  dateLabel,
  demoDate,
  readSchools,
  seedSchools,
  subscribeSchools,
  type School,
} from "../school-data";
import { switchWorkspaceTheme } from "../workspace-theme";
import {
  baseCampus,
  queueDues,
  readCampus,
  subscribeCampus,
  updateCampus,
  type Launch,
  type Notice,
} from "./records";
import { Editor } from "./editor";
import { Dashboard } from "./dashboard";
import {
  Courses,
  Exams,
  Fees,
  Finance,
  Messages,
  StudentDetail,
  Students,
  TeacherDetail,
  Teachers,
} from "./sections";
import "./workspace.css";
const sections = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "students", label: "Students", icon: GraduationCap },
  { id: "teachers", label: "Teachers", icon: Headphones },
  { id: "courses", label: "Courses & timetable", icon: CalendarDays },
  { id: "exams", label: "Exams", icon: Music2 },
  { id: "fees", label: "Fees & payments", icon: CreditCard },
  { id: "finance", label: "Finance", icon: IndianRupee },
  { id: "messages", label: "Messages", icon: Bell },
] as const;
type Overlay = "search" | "profile" | "help" | Launch | Notice | null;
const subscribeHash = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
const hash = () => window.location.hash.slice(1) || "overview";
const demoSchools = () => seedSchools;
const hydrated = () => true,
  serverHydrated = () => false,
  noSubscribe = () => () => {};
export default function Workspace({ schoolId }: { schoolId: string }) {
  const schools = useSyncExternalStore(
    subscribeSchools,
    readSchools,
    demoSchools,
  );
  const ready = useSyncExternalStore(noSubscribe, hydrated, serverHydrated);
  const school = schools.find((r) => r.id === schoolId);
  if (!school)
    return (
      <main className="panel campus-missing">
        <h1>{ready ? "School unavailable" : "Opening school…"}</h1>
        {ready && (
          <Link href="/#schools" className="secondary">
            Return to school directory
          </Link>
        )}
      </main>
    );
  return <SchoolWorkspace key={school.id} school={school} />;
}
function SchoolWorkspace({ school }: { school: School }) {
  const s = useSyncExternalStore(
    subscribeCampus,
    () => readCampus(school.id),
    () => baseCampus(school.id),
  );
  const route = useSyncExternalStore(subscribeHash, hash, () => "overview"),
    [path, person] = route.split("/");
  const active = sections.find((r) => r.id === path) ?? sections[0];
  const [overlay, setOverlay] = useState<Overlay>(null),
    [query, setQuery] = useState(""),
    [message, notify] = useState(""),
    [theme, setTheme] = useState("light");
  useEffect(() => {
    const sync = () =>
      setTheme(document.documentElement.dataset.theme ?? "light");
    sync();
    const shortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (document.querySelector("dialog[open]")) return;
        setQuery("");
        setOverlay("search");
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    updateCampus(school.id, (data) => queueDues(data, school.name)).catch(() =>
      notify("Could not prepare fee reminders."),
    );
  }, [school.id, school.name, s.fees, s.entries, s.automation.fees]);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => notify(""), 3300);
      return () => clearTimeout(timer);
    }
  }, [message]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  const student =
      path === "students" ? s.students.find((r) => r.id === person) : undefined,
    teacher =
      path === "teachers" ? s.teachers.find((r) => r.id === person) : undefined;
  const actions = {
    s,
    school,
    edit: (l: Launch) => setOverlay(l),
    notify,
    preview: (n: Notice) => setOverlay(n),
  };
  const search = () => {
    setQuery("");
    setOverlay("search");
  };
  const go = (target: string) => {
    setOverlay(null);
    window.location.hash = target;
  };
  const themeButtons = [
    { v: "light", Icon: Sun },
    { v: "dark", Icon: Moon },
  ].map(({ v, Icon }) => (
    <button
      key={v}
      title={v === "light" ? "Light mode" : "Dark mode"}
      aria-label={v === "light" ? "Light mode" : "Dark mode"}
      aria-pressed={theme === v}
      onClick={(e) => switchWorkspaceTheme(v, e, setTheme, notify)}
    >
      <Icon size={19} />
    </button>
  ));
  const close = () => setOverlay(null);
  const needle = query.trim().toLowerCase();
  const matches = sections.filter((r) =>
    r.label.toLowerCase().includes(needle),
  );
  const people = needle
    ? [
        ...s.students.map((r) => ({
          name: r.name,
          role: "Student",
          target: "students/" + r.id,
        })),
        ...s.teachers.map((r) => ({
          name: r.name,
          role: "Teacher",
          target: "teachers/" + r.id,
        })),
      ]
        .filter((r) => r.name.toLowerCase().includes(needle))
        .slice(0, 8)
    : [];
  const heading = student?.name ?? teacher?.name ?? active.label;
  const prompts: Record<string, [string, Launch]> = {
    students: student
      ? ["Edit student", { kind: "students", original: student }]
      : ["Add student", { kind: "students" }],
    teachers: teacher
      ? ["Edit teacher", { kind: "teachers", original: teacher }]
      : ["Add teacher", { kind: "teachers" }],
    courses: ["Schedule class", { kind: "lessons" }],
    exams: ["Register for exam", { kind: "exams" }],
    fees: ["Issue fee", { kind: "fees" }],
    finance: ["Add ledger entry", { kind: "entries" }],
    messages: ["Compose announcement", { kind: "messages" }],
  };
  const primary = prompts[active.id];
  return (
    <div className="shell campus-shell">
      <WorkspaceChrome
        schoolName={school.name}
        person={school.admin}
        role="School Admin"
        profileLabel="School administrator profile"
        workspace="School workspace"
        active={active.id}
        sections={sections}
        themeButtons={themeButtons}
        search={search}
        help={() => setOverlay("help")}
        profile={() => setOverlay("profile")}
        extraTool={
          <button
            aria-label="Open message outbox"
            onClick={() => go("messages")}
          >
            <Bell />
            {s.messages.length > 0 && <i />}
          </button>
        }
      />
      <main id="workspace" key={route} tabIndex={-1}>
        {(student || teacher) && (
          <a href={"#" + path} className="back-link">
            <ChevronLeft size={15} />
            {active.label}
          </a>
        )}
        {active.id === "overview" ? (
          <>
            <h1 className="sr-only">{school.name} overview</h1>
            <Dashboard {...actions} />
          </>
        ) : (
          <>
            <div className="page-heading">
              <h1>
                {heading.split(" ").map((w, i) => (
                  <span key={i} style={{ "--i": i } as CSSProperties}>
                    {w}{" "}
                  </span>
                ))}
              </h1>
              <div className="row-actions">
                {active.id === "fees" && (
                  <button
                    className="secondary"
                    onClick={() => actions.edit({ kind: "payment" })}
                  >
                    Record payment
                  </button>
                )}
                <button
                  className="primary"
                  onClick={() => actions.edit(primary[1])}
                >
                  <Plus size={15} />
                  {primary[0]}
                </button>
              </div>
            </div>
            <div className="workspace-stack">
              {active.id === "students" &&
                (student ? (
                  <StudentDetail student={student} a={actions} />
                ) : (
                  <Students {...actions} />
                ))}
              {active.id === "teachers" &&
                (teacher ? (
                  <TeacherDetail teacher={teacher} a={actions} />
                ) : (
                  <Teachers {...actions} />
                ))}
              {active.id === "courses" && <Courses {...actions} />}
              {active.id === "exams" && <Exams {...actions} />}
              {active.id === "fees" && <Fees {...actions} />}
              {active.id === "finance" && <Finance {...actions} />}
              {active.id === "messages" && <Messages {...actions} />}
            </div>
          </>
        )}
      </main>
      {overlay === "search" && (
        <Modal close={close} title="School workspace">
          <label className="search modal-search">
            <Search size={18} />
            <input
              autoFocus
              aria-label="Search sections, students and teachers"
              placeholder="Search sections, students and teachers…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="results">
            {matches.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => go(id)}>
                <Icon size={16} />
                {label}
                <ArrowRight size={15} />
              </button>
            ))}
            {people.map((r) => (
              <button key={r.target} onClick={() => go(r.target)}>
                <span>
                  {r.name}
                  <small>{r.role}</small>
                </span>
                <ArrowRight size={15} />
              </button>
            ))}
            {!matches.length && !people.length && (
              <p className="empty">No matches.</p>
            )}
          </div>
        </Modal>
      )}
      {overlay === "profile" && (
        <Modal close={close} title="School administrator">
          <div className="info">
            <div className="identity">
              <b>{school.admin}</b>
              <small>
                {school.name} · {school.city}
              </small>
            </div>
            <div className="row">
              <span>Appearance</span>
              <div className="themes mobile-themes">{themeButtons}</div>
            </div>
            <a
              className="secondary"
              href={"/#schools/" + encodeURIComponent(school.id)}
            >
              Open Super Admin school profile <ArrowRight size={15} />
            </a>
          </div>
        </Modal>
      )}
      {overlay === "help" && (
        <Modal close={close} title="School workspace">
          <div className="info">
            <b>{school.name}</b>
            <p>
              School records and message previews are saved in this browser. The
              demo calendar is set to {dateLabel(demoDate)}.
            </p>
          </div>
        </Modal>
      )}
      {overlay &&
        typeof overlay === "object" &&
        ("body" in overlay ? (
          <Modal title={overlay.kind} close={close}>
            <div className="info">
              <small>
                {overlay.recipient} · {dateLabel(overlay.date)}
              </small>
              <p className="campus-message">{overlay.body}</p>
            </div>
          </Modal>
        ) : (
          <Editor
            launch={overlay}
            s={s}
            school={school}
            close={close}
            done={(text) => {
              notify(text);
              close();
            }}
          />
        ))}
      <div role="status" className={message ? "toast" : "sr-only"}>
        {message}
      </div>
    </div>
  );
}
