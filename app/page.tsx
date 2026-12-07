"use client";
import Image from "next/image";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  ArrowRight,
  ChevronLeft,
  Bell,
  CalendarClock,
  ChevronDown,
  CircleHelp,
  Command,
  CreditCard,
  IndianRupee,
  LayoutGrid,
  Layers3,
  Moon,
  Plus,
  School as SchoolIcon,
  Search,
  Sun,
} from "./icons";
import { Modal, SchoolForm } from "./controls";
import { Overview, SchoolMark, SchoolTable, type Filter } from "./overview";
import {
  dateLabel,
  locked,
  planFor,
  readPlans,
  readPayments,
  receivedThisMonth,
  seedPlans,
  seedPayments,
  readSchools,
  saveSchool,
  seedSchools,
  status,
  subscribeSchools,
  type School,
  type PlanRecord,
} from "./school-data";
import { PlanForm, RenewalForm, PaymentForm, Reminder } from "./billing-forms";
import { PlanCatalog, Revenue, SchoolProfile } from "./billing-views";

const sections = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutGrid,
    heading: "Overview",
  },
  {
    id: "schools",
    label: "Schools",
    icon: SchoolIcon,
    heading: "Schools",
    description: "Find a music school and manage its workspace details.",
  },
  {
    id: "plans",
    label: "Plans",
    icon: Layers3,
    heading: "Subscription plans",
    description: "Billing cycles and pricing across your music schools.",
  },
  {
    id: "subscriptions",
    label: "Subscriptions",
    icon: CalendarClock,
    heading: "Subscriptions",
    description: "Track school subscriptions and review upcoming renewals.",
  },
  {
    id: "revenue",
    label: "Revenue",
    icon: CreditCard,
    heading: "Payments & revenue",
    description:
      "Monitor subscription revenue and record payments from your schools.",
  },
] as const;
type Section = (typeof sections)[number]["id"];
type SchoolAction = "edit" | "renew" | "reminder";
type Overlay =
  | "add"
  | "search"
  | "alerts"
  | "help"
  | "profile"
  | { kind: SchoolAction; school: School }
  | { kind: "payment"; school?: School }
  | { kind: "plan"; plan?: PlanRecord }
  | null;
const serverSection = () => "overview";
function currentRoute() {
  return location.hash.slice(1) || "overview";
}
function listenHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}
const defaultFilter: Filter = "All schools";

export default function Dashboard() {
  const schools = useSyncExternalStore(
    subscribeSchools,
    readSchools,
    () => seedSchools,
  );
  const catalog = useSyncExternalStore(
    subscribeSchools,
    readPlans,
    () => seedPlans,
  );
  const payments = useSyncExternalStore(
    subscribeSchools,
    readPayments,
    () => seedPayments,
  );
  const route = useSyncExternalStore(listenHash, currentRoute, serverSection);
  const [routeSection, schoolId] = route.split("/");
  const active = sections.find((s) => s.id === routeSection) ?? sections[0];
  const section = active.id;
  const detail =
    section === "schools" && schoolId
      ? schools.find((s) => s.id === schoolId)
      : undefined;
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [filter, setFilter] = useState<Filter>(defaultFilter);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [theme, setTheme] = useState("light");
  useEffect(() => {
    const syncTheme = () =>
      setTheme(document.documentElement.dataset.theme ?? "light");
    syncTheme();
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuery("");
        setOverlay((v) => (v === "search" ? null : "search"));
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);
  function changeTheme(next: string, event: React.MouseEvent) {
    if (next === theme) return;
    const root = document.documentElement;
    const update = () => {
      root.setAttribute("data-theme", next);
      setTheme(next);
      try {
        localStorage.setItem("unichord.theme", next);
      } catch {
        setMessage("Theme changed for this visit.");
      }
    };
    if (
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const rect = event.currentTarget.getBoundingClientRect();
      root.style.setProperty(
        "--origin",
        rect.left +
          rect.width / 2 +
          "px " +
          (rect.top + rect.height / 2) +
          "px",
      );
      document.startViewTransition(update);
    } else update();
  }
  function go(target: Section, nextFilter: Filter = defaultFilter) {
    setOverlay(null);
    setFilter(nextFilter);
    location.hash = target;
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const browse = (f: Filter) =>
    go(
      ["Due in 30 days", "Overdue", "Paid schools"].includes(f)
        ? "subscriptions"
        : "schools",
      f,
    );
  const alerts = schools
    .filter((s) => ["Overdue", "Renewal due"].includes(status(s)))
    .sort((a, b) => a.renewal.localeCompare(b.renewal));
  const close = () => setOverlay(null);
  function openSchool(school: School) {
    close();
    location.hash = "schools/" + school.id;
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const title = detail ? detail.name : active.heading;
  function done(text: string) {
    setMessage(text);
    close();
  }
  const overlayTitle = !overlay
    ? ""
    : typeof overlay === "string"
      ? {
          add: "Register a school",
          search: "Search workspace",
          alerts: "Renewal alerts",
          help: "Workspace information",
          profile: "Administrator profile",
        }[overlay]
      : overlay.kind === "plan"
        ? overlay.plan
          ? "Edit plan"
          : "Create a plan"
        : {
            edit: "Edit school",
            renew:
              overlay.school?.plan === "Trial"
                ? "Convert trial to paid"
                : "Renew subscription",
            reminder: "Renewal reminder",
            payment: "Record payment",
          }[overlay.kind];
  const matching = schools.filter((s) =>
    (s.name + " " + s.city).toLowerCase().includes(query.toLowerCase().trim()),
  );
  const matchesPage = sections.filter((s) =>
    (s.label + " " + s.heading)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const themeButtons = (
    <>
      {[
        { name: "light", icon: Sun },
        { name: "dark", icon: Moon },
      ].map(({ name, icon: Icon }) => (
        <button
          key={name}
          aria-label={name === "dark" ? "Dark mode" : "Light mode"}
          aria-pressed={name === theme}
          title={name === "dark" ? "Dark mode" : "Light mode"}
          onClick={(e) => changeTheme(name, e)}
        >
          <Icon size={19} />
        </button>
      ))}
    </>
  );
  return (
    <div className="shell">
      <a className="skip" href="#workspace">
        Skip to content
      </a>
      <header>
        <a
          href="#overview"
          className="brand"
          onClick={() => setFilter(defaultFilter)}
        >
          <Image src="/unichord.svg" width={42} height={42} alt="" />
          <b>UniChord</b>
        </a>
        <div className="header-right">
          <div className="tools">
            <button
              title="Search workspace (Ctrl / ⌘ K)"
              aria-haspopup="dialog"
              onClick={() => {
                setQuery("");
                setOverlay("search");
              }}
            >
              <span className="desktop-search">
                <Search />
                <span className="sr-only">Search workspace</span>
              </span>
              <span className="mobile-menu">
                <svg
                  aria-hidden="true"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                >
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <span className="sr-only">Open workspace menu</span>
              </span>
            </button>
            <button
              title="Renewal alerts"
              aria-label="Renewal alerts"
              onClick={() => setOverlay("alerts")}
            >
              <Bell />
              {alerts.length > 0 && <i />}
            </button>
            <button
              title="Workspace information"
              aria-label="Workspace information"
              onClick={() => setOverlay("help")}
            >
              <CircleHelp />
            </button>
          </div>
          <button
            className="profile"
            onClick={() => setOverlay("profile")}
            aria-label="View administrator profile"
          >
            <Image src="/admin-avatar.svg" width={38} height={38} alt="" />
            <span>
              <b>Arjun Menon</b>
              <small>Super Admin</small>
            </span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>
      <aside className="rail" aria-label="Workspace tools">
        <div className="rail-group themes">{themeButtons}</div>
        <nav aria-label="Workspace shortcuts" className="rail-group rail-nav">
          {sections.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={"#" + id}
              title={label}
              aria-label={label}
              aria-current={id === section ? "page" : undefined}
              onClick={() => {
                setFilter(defaultFilter);
                window.scrollTo(0, 0);
              }}
            >
              <Icon size={18} />
            </a>
          ))}
        </nav>
        <div className="rail-group">
          <button
            aria-label="Open command search"
            title="Command search"
            onClick={() => {
              setQuery("");
              setOverlay("search");
            }}
          >
            <Command size={17} />
          </button>
        </div>
      </aside>
      <main id="workspace" key={route}>
        {detail && (
          <a className="back-link" href="#schools">
            <ChevronLeft size={15} />
            School directory
          </a>
        )}
        {active.id === "overview" ? (
          <h1 className="sr-only">Overview</h1>
        ) : (
          <div className="page-heading">
            <div>
              <h1>
                {title.split(" ").map((word, i) => (
                  <span key={i} style={{ "--i": i } as CSSProperties}>
                    {word}{" "}
                  </span>
                ))}
              </h1>
              <p>
                {detail
                  ? detail.city + " · " + detail.admin
                  : active.description}
              </p>
            </div>
            {section === "schools" && !detail && (
              <button className="primary" onClick={() => setOverlay("add")}>
                <Plus size={16} /> Add school
              </button>
            )}
            {section === "plans" && (
              <button
                className="primary"
                onClick={() => setOverlay({ kind: "plan" })}
              >
                <Plus size={16} /> Create plan
              </button>
            )}
            {section === "revenue" && (
              <button
                className="primary"
                onClick={() => setOverlay({ kind: "payment" })}
              >
                <Plus size={16} /> Record payment
              </button>
            )}
          </div>
        )}
        {section === "overview" && (
          <Overview
            schools={schools}
            add={() => setOverlay("add")}
            catalog={catalog}
            edit={openSchool}
            browse={browse}
            showRevenue={() => go("revenue")}
            received={receivedThisMonth(payments)}
            tableFilter={filter}
            setTableFilter={setFilter}
          />
        )}
        {((section === "schools" && !detail) ||
          section === "subscriptions") && (
          <SchoolTable
            schools={schools}
            title={
              section === "schools"
                ? "School directory"
                : "School subscriptions"
            }
            catalog={catalog}
            edit={openSchool}
            filter={filter}
            setFilter={setFilter}
            renew={
              section === "subscriptions"
                ? (school) => setOverlay({ kind: "renew", school })
                : undefined
            }
            remind={
              section === "subscriptions"
                ? (school) => setOverlay({ kind: "reminder", school })
                : undefined
            }
          />
        )}
        {detail && (
          <SchoolProfile
            school={detail}
            catalog={catalog}
            payments={payments}
            edit={(school) => setOverlay({ kind: "edit", school })}
            renew={(school) => setOverlay({ kind: "renew", school })}
            remind={(school) => setOverlay({ kind: "reminder", school })}
            pay={(school) => setOverlay({ kind: "payment", school })}
          />
        )}
        {section === "plans" && (
          <PlanCatalog
            catalog={catalog}
            schools={schools}
            edit={(plan) => setOverlay({ kind: "plan", plan })}
            view={(plan) => go("schools", `plan:${plan.id}`)}
          />
        )}
        {section === "revenue" && (
          <Revenue
            schools={schools}
            catalog={catalog}
            payments={payments}
            open={openSchool}
          />
        )}
      </main>
      {overlay && (
        <Modal
          key={typeof overlay === "string" ? overlay : overlayTitle}
          title={overlayTitle}
          close={close}
        >
          {(overlay === "add" ||
            (typeof overlay === "object" && overlay.kind === "edit")) && (
            <SchoolForm
              catalog={catalog}
              school={typeof overlay === "object" ? overlay.school : undefined}
              submit={async (record) => {
                await locked(() =>
                  saveSchool(
                    record,
                    typeof overlay === "object" ? overlay.school : undefined,
                  ),
                );
                if (overlay === "add") {
                  setMessage("School registered.");
                  openSchool(record);
                } else done("School details saved.");
              }}
            />
          )}
          {typeof overlay === "object" && overlay.kind === "plan" && (
            <PlanForm
              original={overlay.plan}
              done={() =>
                done(overlay.plan ? "Plan updated." : "Plan created.")
              }
            />
          )}
          {typeof overlay === "object" && overlay.kind === "payment" && (
            <PaymentForm
              school={overlay.school}
              catalog={catalog}
              schools={schools}
              done={() => done("Payment recorded.")}
            />
          )}
          {typeof overlay === "object" && overlay.kind === "renew" && (
            <RenewalForm
              school={overlay.school}
              catalog={catalog}
              done={() => done("Subscription updated.")}
            />
          )}
          {typeof overlay === "object" && overlay.kind === "reminder" && (
            <Reminder
              school={overlay.school}
              plan={planFor(overlay.school, catalog)}
            />
          )}
          {overlay === "search" && (
            <>
              <label className="search modal-search">
                <Search size={18} />
                <input
                  aria-label="Search workspace records"
                  placeholder="Search schools or pages…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div className="results">
                {matchesPage.map(({ id, label, icon: Icon }) => (
                  <button key={id} onClick={() => go(id)}>
                    <Icon size={17} />
                    {label}
                    <ArrowRight size={14} />
                  </button>
                ))}
                {matching.slice(0, 20).map((s) => (
                  <button key={s.id} onClick={() => openSchool(s)}>
                    <SchoolMark school={s} />
                    <span>
                      {s.name}
                      <small>{s.city}</small>
                    </span>
                  </button>
                ))}
                {!matching.length && !matchesPage.length && (
                  <p className="empty">No matching schools or pages.</p>
                )}
              </div>
            </>
          )}
          {overlay === "alerts" && (
            <div className="results">
              {alerts.length === 0 && (
                <p className="empty">No renewals need attention.</p>
              )}
              {alerts.map((s) => (
                <button key={s.id} onClick={() => openSchool(s)}>
                  <SchoolMark school={s} />
                  <span>
                    {s.name}
                    <small>
                      {status(s)} · {dateLabel(s.renewal)}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {overlay === "help" && (
            <div className="info">
              <p>
                This demo shows your platform as of 7 December 2026. Add a
                school or select its name to update its details.
              </p>
              <p>
                Schools, plans, payments, renewals and your theme preference are
                saved in this browser.
              </p>
            </div>
          )}
          {overlay === "profile" && (
            <div className="info">
              <div className="identity">
                <Image src="/admin-avatar.svg" width={54} height={54} alt="" />
                <span>
                  <b>Arjun Menon</b>
                  <small>Platform administrator · UniChord</small>
                </span>
              </div>
              <div className="row">
                <span>Appearance</span>
                <div className="themes mobile-themes">{themeButtons}</div>
              </div>
              <div className="row">
                <span>Billing currency</span>
                <b>
                  <IndianRupee size={14} /> INR
                </b>
              </div>
            </div>
          )}
        </Modal>
      )}
      <div role="status" className={message ? "toast" : "sr-only"}>
        {message}
      </div>
    </div>
  );
}
