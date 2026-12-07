"use client";
import { useState, type CSSProperties } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  GraduationCap,
  Headphones,
  Plus,
} from "../icons";
import { dateLabel, demoDate, money } from "../school-data";
import {
  feeBalance,
  feeStatus,
  lessonOrder,
  schoolWeek,
  totals,
  type Campus,
} from "./records";
import type { Actions } from "./sections";
import { Table } from "./tables";
const month = demoDate.slice(0, 7);
function CashChart({ s }: { s: Campus }) {
  const [focus, set] = useState<number | null>(null);
  const data = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(demoDate + "T12:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + i - 5);
    const key = d.toISOString().slice(0, 7);
    return {
      label: d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }),
      ...totals(s.entries.filter((e) => e.date.startsWith(key))),
    };
  });
  const max = Math.max(
    1000,
    Math.ceil(
      Math.max(...data.map((p) => Math.max(p.income, p.expense))) / 10000,
    ) * 10000,
  );
  return (
    <section className="panel chart-panel">
      <h2>School cash flow</h2>
      <p className="muted">Income and expenses over six months</p>
      <div className="plot">
        <div className="row">
          <b>Monthly totals</b>
          <div className="legend">
            <span>Income</span>
            <span>Expenses</span>
          </div>
        </div>
        <div className="plot-body">
          <div className="ticks">
            {[1, 0.75, 0.5, 0.25, 0].map((n) => (
              <span key={n}>{Math.round((n * max) / 1000)}k</span>
            ))}
          </div>
          <div className="columns">
            {data.map((p, i) => (
              <button
                className="column campus-chart-column"
                key={p.label}
                aria-label={
                  p.label +
                  " income " +
                  money(p.income) +
                  ", expenses " +
                  money(p.expense)
                }
                onFocus={() => set(i)}
                onBlur={() => set(null)}
                onMouseEnter={() => set(i)}
                onMouseLeave={() => set(null)}
                onClick={() => set(i)}
              >
                <i
                  className="campus-bar income"
                  style={{ height: (p.income / max) * 100 + "%" }}
                />
                <i
                  className="campus-bar expense"
                  style={{ height: (p.expense / max) * 100 + "%" }}
                />
                <span className="month">{p.label}</span>
              </button>
            ))}
          </div>
        </div>
        {focus !== null && (
          <div className="chart-tip">
            {data[focus].label} · {money(data[focus].income)} in ·{" "}
            {money(data[focus].expense)} out
          </div>
        )}
      </div>
    </section>
  );
}
export function Dashboard({ s, edit }: Actions) {
  const fees = s.fees.filter((f) => f.due.startsWith(month)),
    charged = fees.reduce((n, f) => n + f.amount, 0),
    owing = fees.reduce((n, f) => n + feeBalance(s, f), 0);
  const collected = charged - owing,
    percent = charged ? Math.round((collected / charged) * 100) : 0;
  const overdue = s.fees
    .filter((f) => feeStatus(s, f) === "Overdue")
    .sort((a, b) => a.due.localeCompare(b.due));
  const lessons = s.lessons
    .filter((l) => l.status !== "Cancelled" && l.date === demoDate)
    .sort(lessonOrder);
  const metrics = [
    {
      title: "Active students",
      value: s.students.filter((st) => st.status === "Active").length,
      icon: GraduationCap,
      detail: "Enrolled at school",
      target: "students",
    },
    {
      title: "Teachers",
      value: s.teachers.length,
      icon: Headphones,
      detail: "Teaching faculty",
      target: "teachers",
    },
    {
      title: "Classes this week",
      value: s.lessons.filter(schoolWeek).length,
      icon: CalendarDays,
      detail: "7–13 December",
      target: "courses",
    },
    {
      title: "Upcoming exams",
      value: s.exams.filter(
        (e) =>
          e.date >= demoDate && ["Registered", "Preparing"].includes(e.status),
      ).length,
      icon: CalendarClock,
      detail: "Student registrations",
      target: "exams",
    },
  ];
  return (
    <div className="overview-grid">
      <section className="panel summary">
        <div className="row">
          <span>December fees collected</span>
          <span className="currency">
            <i /> INR
          </span>
        </div>
        <strong className="big-money">{money(collected)}</strong>
        <div className="comparison">
          of {money(charged)} billed for December
        </div>
        <div className="action-pair">
          <button
            className="primary"
            onClick={() => edit({ kind: "students" })}
          >
            <Plus size={16} /> Add student
          </button>
          <a className="secondary" href="#fees">
            View fees <ArrowUpRight size={15} />
          </a>
        </div>
        <div className="mix">
          <div className="mix-title">
            Collection progress <small>{percent}% paid</small>
          </div>
          <div className="track">
            <i style={{ width: percent + "%" }} />
          </div>
          <div className="row">
            <small>Outstanding this month</small>
            <b>{money(owing)}</b>
          </div>
        </div>
      </section>
      <section className="panel metrics" aria-label="School metrics">
        {metrics.map(({ title, value, icon: Icon, detail, target }, i) => (
          <a
            href={"#" + target}
            key={target}
            className={"metric metric-" + i}
            style={{ "--i": i } as CSSProperties}
          >
            <span className="metric-title">
              {title}
              <i>
                <Icon size={16} />
              </i>
            </span>
            <strong>{value}</strong>
            <small>{detail}</small>
          </a>
        ))}
      </section>
      <CashChart s={s} />
      <div className="side-stack">
        <section className="panel">
          <div className="row">
            <h2>Today’s timetable</h2>
            <a
              className="round"
              aria-label="Open class timetable"
              href="#courses"
            >
              <ArrowUpRight size={16} />
            </a>
          </div>
          <small>{dateLabel(demoDate)}</small>
          {lessons.slice(0, 5).map((l) => (
            <button
              className="renew-row campus-slot"
              key={l.id}
              onClick={() => edit({ kind: "lessons", original: l })}
            >
              <i />
              <span>
                {l.name}
                <small>
                  {l.room} ·{" "}
                  {s.teachers.find((t) => t.id === l.teacherId)?.name}
                </small>
              </span>
              <b>{l.start}</b>
            </button>
          ))}
          {!lessons.length && (
            <p className="empty">No classes scheduled today.</p>
          )}
        </section>
      </div>
      <div className="directory">
        <Table
          title="Fees to follow up"
          rows={overdue}
          limit={5}
          search={(r) =>
            r.name + " " + s.students.find((st) => st.id === r.studentId)?.name
          }
          empty="All overdue fees have been settled."
          cols={[
            [
              "Student",
              (f) => (
                <a className="campus-link" href={"#students/" + f.studentId}>
                  {s.students.find((st) => st.id === f.studentId)?.name}
                </a>
              ),
            ],
            ["Due date", (f) => dateLabel(f.due)],
            ["Balance", (f) => money(feeBalance(s, f))],
            [
              "Action",
              (f) => (
                <button
                  className="campus-link"
                  onClick={() => edit({ kind: "payment", feeId: f.id })}
                >
                  Record payment
                </button>
              ),
            ],
          ]}
        />
      </div>
    </div>
  );
}
