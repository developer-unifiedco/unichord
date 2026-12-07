"use client";
import { useState, type CSSProperties } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BellRing,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  Disc3,
  GraduationCap,
  Headphones,
  Layers3,
  ListFilter,
  Music2,
  Piano,
  Plus,
  Radio,
  School as SchoolIcon,
  Search,
  Sparkles,
} from "./icons";
import { Choice } from "./controls";
import {
  dateLabel,
  daysUntil,
  money,
  monthlyValue,
  planFor,
  recurring,
  type PlanRecord,
  plans,
  status,
  type Plan,
  type School,
} from "./school-data";

const marks = [
  AudioLines,
  Music2,
  Piano,
  Radio,
  Disc3,
  Headphones,
  GraduationCap,
  Layers3,
];
const colors = [
  "#625bd7",
  "#da8450",
  "#386fac",
  "#368676",
  "#935bbe",
  "#bc617c",
  "#626371",
  "#5f8438",
];
export function SchoolMark({ school }: { school: School }) {
  const index =
    [...school.id].reduce((n, c) => n + c.charCodeAt(0), 0) % marks.length;
  const Mark = marks[index];
  return (
    <span className="school-mark" style={{ backgroundColor: colors[index] }}>
      <Mark size={15} />
    </span>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span className={"status " + value.toLowerCase().replace(/ /g, "-")}>
      {value}
    </span>
  );
}
export type Filter =
  | "All schools"
  | "Paid schools"
  | "Trial"
  | "Due in 30 days"
  | "Overdue"
  | Plan
  | `plan:${string}`;
export const qualifies = (s: School, f: Filter) =>
  f === "All schools" ||
  (f === "Paid schools" && s.plan !== "Trial") ||
  (f === "Due in 30 days" && status(s) === "Renewal due") ||
  status(s) === f ||
  s.plan === f ||
  f === "plan:" + (s.planId ?? s.plan);
export function SchoolTable({
  schools,
  catalog,
  title,
  edit,
  filter,
  setFilter,
  renew,
  remind,
}: {
  schools: School[];
  catalog: PlanRecord[];
  title: string;
  edit: (s: School) => void;
  filter: Filter;
  setFilter: (s: Filter) => void;
  renew?: (s: School) => void;
  remind?: (s: School) => void;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const filtered = schools.filter(
    (s) =>
      qualifies(s, filter) &&
      (s.name + " " + s.city + " " + s.id)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 6));
  const current = Math.min(page, pages - 1);
  const start = current * 6;
  return (
    <section className="panel directory">
      <div className="table-head">
        <h2>{title}</h2>
        <div className="table-controls">
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Search schools"
              value={query}
              placeholder="Search schools…"
              onChange={(e) => {
                setPage(0);
                setQuery(e.target.value);
              }}
            />
          </label>
          <div className="filter-wrap">
            <ListFilter size={15} />
            <Choice
              label="Filter schools"
              items={[
                "All schools",
                "Paid schools",
                "Monthly",
                "Annual",
                "Trial",
                "Due in 30 days",
                "Overdue",
                ...catalog.map((p) => "plan:" + p.id),
              ]}
              searchable={catalog.length > 7}
              getLabel={(key) =>
                key.startsWith("plan:")
                  ? "Plan · " +
                    (catalog.find((p) => p.id === key.slice(5))?.name ?? "Plan")
                  : key
              }
              value={filter}
              onChange={(v) => {
                setPage(0);
                setFilter(v as Filter);
              }}
            />
          </div>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>School</th>
              <th>Plan</th>
              <th>Students</th>
              <th>Renewal</th>
              <th>Status</th>
              {renew && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.slice(start, start + 6).map((s) => (
              <tr key={s.id}>
                <td>
                  <button onClick={() => edit(s)} className="school-link">
                    <SchoolMark school={s} />
                    <span>
                      {s.name}
                      <small>{s.city}</small>
                    </span>
                  </button>
                </td>
                <td>{planFor(s, catalog).name}</td>
                <td>{s.students.toLocaleString("en-IN")}</td>
                <td>{dateLabel(s.renewal)}</td>
                <td>
                  <Badge value={status(s)} />
                </td>
                {renew && (
                  <td>
                    <div className="row-actions">
                      <button
                        className="text-button"
                        onClick={() => renew(s)}
                        aria-label={
                          (s.plan === "Trial" ? "Convert " : "Renew ") + s.name
                        }
                      >
                        {s.plan === "Trial" ? "Convert" : "Renew"}
                      </button>
                      <button
                        className="round"
                        aria-label={"Preview reminder for " + s.name}
                        title="Preview reminder"
                        onClick={() => remind?.(s)}
                      >
                        <BellRing size={15} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && (
        <p className="empty">No schools match this search.</p>
      )}
      <div className="table-foot">
        <span>
          {filtered.length ? start + 1 : 0}–
          {Math.min(start + 6, filtered.length)} of {filtered.length} schools
        </span>
        <div>
          <button
            aria-label="Previous page"
            className="round"
            disabled={!current}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            {current + 1} / {pages}
          </span>
          <button
            aria-label="Next page"
            className="round"
            disabled={current + 1 >= pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}

export function RevenueChart({
  schools,
  catalog,
}: {
  schools: School[];
  catalog: PlanRecord[];
}) {
  const [focus, setFocus] = useState<number | null>(null);
  const history = [
    ["May", 12, 7],
    ["Jun", 15, 9],
    ["Jul", 14, 10],
    ["Aug", 19, 11],
    ["Sep", 21, 12],
    ["Oct", 23, 13],
    ["Nov", 25, 15],
  ] as const;
  const data = [
    ...history.map(([month, monthly, annual]) => ({
      month: String(month),
      monthly: monthly * monthlyValue("Monthly"),
      annual: annual * monthlyValue("Annual"),
    })),
    {
      month: "Dec",
      monthly: schools
        .filter((s) => s.plan === "Monthly")
        .reduce((sum, s) => sum + recurring(s, catalog), 0),
      annual: schools
        .filter((s) => s.plan === "Annual")
        .reduce((sum, s) => sum + recurring(s, catalog), 0),
    },
  ];
  const max =
    Math.ceil(Math.max(...data.map((m) => m.monthly + m.annual)) / 20000) *
    20000;
  return (
    <section className="panel chart-panel">
      <h2>Revenue overview</h2>
      <p className="muted">Monthly recurring revenue by billing cycle</p>
      <div className="plot">
        <div className="row">
          <b>MRR trend</b>
          <div className="legend">
            <span>Annual</span>
            <span>Monthly</span>
          </div>
        </div>
        <div className="plot-body">
          <div className="ticks">
            {[1, 0.75, 0.5, 0.25, 0].map((v) => (
              <span key={v}>{(max * v) / 1000}k</span>
            ))}
          </div>
          <div className="columns">
            {data.map((m, i) => (
              <button
                className="column"
                key={m.month}
                onMouseEnter={() => setFocus(i)}
                onMouseLeave={() => setFocus(null)}
                onFocus={() => setFocus(i)}
                onBlur={() => setFocus(null)}
                onClick={() => setFocus(focus === i ? null : i)}
                aria-label={m.month + " MRR " + money(m.monthly + m.annual)}
              >
                <span
                  className="bar-stack"
                  style={
                    {
                      height: ((m.monthly + m.annual) / max) * 100 + "%",
                      "--i": i,
                    } as CSSProperties
                  }
                >
                  <i className="annual-bar" style={{ flex: m.annual }} />
                  <i className="month-bar" style={{ flex: m.monthly }} />
                </span>
                <span className="month">{m.month}</span>
              </button>
            ))}
          </div>
        </div>
        {focus !== null && (
          <div className="chart-tip">
            {data[focus].month} ·{" "}
            {money(data[focus].monthly + data[focus].annual)}
          </div>
        )}
      </div>
    </section>
  );
}

export function Overview({
  schools,
  catalog,
  add,
  edit,
  browse,
  showRevenue,
  received,
  tableFilter,
  setTableFilter,
}: {
  schools: School[];
  catalog: PlanRecord[];
  add: () => void;
  edit: (s: School) => void;
  browse: (f: Filter) => void;
  showRevenue: () => void;
  received: number;
  tableFilter: Filter;
  setTableFilter: (f: Filter) => void;
}) {
  const count = (p: Plan) => schools.filter((s) => s.plan === p).length;
  const paid = schools.length - count("Trial");
  const mrr = schools.reduce((total, s) => total + recurring(s, catalog), 0);
  const due = schools
    .filter((s) => status(s) === "Renewal due")
    .sort((a, b) => a.renewal.localeCompare(b.renewal));
  const overdue = schools.filter((s) => status(s) === "Overdue").length;
  const growth = Math.round(
    (mrr / (25 * monthlyValue("Monthly") + 15 * monthlyValue("Annual")) - 1) *
      100,
  );
  const percent = Math.round((100 * paid) / schools.length);
  const kpis = [
    {
      name: "Registered schools",
      value: schools.length,
      icon: SchoolIcon,
      detail: "Across the platform",
      filter: "All schools",
    },
    {
      name: "Paid subscriptions",
      value: paid,
      icon: CircleCheck,
      detail: "Monthly & annual",
      filter: "Paid schools",
    },
    {
      name: "Schools on trial",
      value: count("Trial"),
      icon: Clock3,
      detail: "Trial workspaces",
      filter: "Trial",
    },
    {
      name: "Upcoming renewals",
      value: due.length,
      icon: CalendarClock,
      detail: "Next 30 days",
      filter: "Due in 30 days",
    },
  ] as const;
  return (
    <div className="overview-grid">
      <section className="panel summary">
        <div className="row">
          <span>Monthly recurring revenue</span>
          <span className="currency">
            <i /> INR
          </span>
        </div>
        <strong className="big-money">{money(mrr)}</strong>
        <div className="comparison">
          <span className="change">
            {growth >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
            {Math.abs(growth)}%
          </span>{" "}
          vs. November
        </div>
        <div className="action-pair">
          <button className="primary" onClick={add}>
            <Plus size={16} /> Add school
          </button>
          <button className="secondary" onClick={showRevenue}>
            View revenue <ArrowUpRight size={16} />
          </button>
        </div>
        <div className="mix">
          <div className="mix-title">
            Billing cycles <small>{schools.length} schools</small>
          </div>
          <div className="plan-tiles">
            {plans.map((plan, i) => {
              const Icon = [CalendarDays, Layers3, Sparkles][i];
              return (
                <button
                  key={plan}
                  className="plan-tile"
                  onClick={() => browse(plan)}
                >
                  <span>
                    <i className={"plan-symbol tone-" + i}>
                      <Icon size={12} />
                    </i>
                    {plan}
                  </span>
                  <strong>{count(plan)}</strong>
                  <small>
                    {Math.round((count(plan) / schools.length) * 100)}% of
                    schools
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      </section>
      <section className="panel metrics" aria-label="Platform metrics">
        {kpis.map(({ name, value, icon: Icon, detail, filter }, i) => (
          <button
            key={name}
            onClick={() => browse(filter)}
            className={"metric metric-" + i}
            style={{ "--i": i } as CSSProperties}
          >
            <span className="metric-title">
              {name}
              <i>
                <Icon size={16} />
              </i>
            </span>
            <strong>{value}</strong>
            <small>
              {i === 0 && <span className="tiny-dot" />}
              {detail}
            </small>
          </button>
        ))}
      </section>
      <RevenueChart schools={schools} catalog={catalog} />
      <div className="side-stack">
        <section className="panel coverage">
          <div className="row">
            <h3>Paid school coverage</h3>
            <b>{percent}%</b>
          </div>
          <div className="track">
            <i style={{ width: percent + "%" }} />
          </div>
          <div className="row">
            <small>
              <b>{paid}</b> paying schools
            </small>
            <small>{schools.length} registered</small>
          </div>
          <button className="collections-link" onClick={showRevenue}>
            <span>December payments</span>
            <b>{money(received)}</b>
            <ArrowUpRight size={14} />
          </button>
        </section>
        <section className="panel renewals">
          <div className="row">
            <h3>
              <BellRing size={17} /> Renewals
            </h3>
            <button
              className="text-button"
              onClick={() => browse("Due in 30 days")}
            >
              View all <ArrowRight size={14} />
            </button>
          </div>
          {overdue > 0 && (
            <button className="overdue-line" onClick={() => browse("Overdue")}>
              <span className="warning-dot" />
              {overdue} overdue renewals <ArrowUpRight size={14} />
            </button>
          )}
          {due.slice(0, 3).map((s) => (
            <button className="renew-row" key={s.id} onClick={() => edit(s)}>
              <SchoolMark school={s} />
              <span>
                {s.name}
                <small>{s.plan} subscription</small>
              </span>
              <b>{daysUntil(s.renewal)}d</b>
            </button>
          ))}
        </section>
      </div>
      <SchoolTable
        schools={schools}
        catalog={catalog}
        title="Registered schools"
        edit={edit}
        filter={tableFilter}
        setFilter={setTableFilter}
      />
    </div>
  );
}
