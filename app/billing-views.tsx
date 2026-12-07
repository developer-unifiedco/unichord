"use client";
import { useState } from "react";
import { Choice } from "./controls";
import { Badge, RevenueChart, SchoolMark } from "./overview";
import {
  ArrowRight,
  Bell,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Layers3,
  Plus,
  Search,
} from "./icons";
import {
  dateLabel,
  receivedThisMonth,
  money,
  plans,
  planFor,
  recurring,
  status,
  type Payment,
  type PlanRecord,
  type School,
} from "./school-data";

type Action = (school: School) => void;
export function PlanCatalog({
  catalog,
  schools,
  edit,
  view,
}: {
  catalog: PlanRecord[];
  schools: School[];
  edit: (p: PlanRecord) => void;
  view: (p: PlanRecord) => void;
}) {
  return (
    <div className="plan-grid">
      {catalog.map((p, i) => {
        const count = schools.filter(
          (s) => (s.planId ?? s.plan) === p.id,
        ).length;
        return (
          <section key={p.id} className="panel plan-detail">
            <div className="row">
              <span className={"plan-symbol tone-" + (i % 3)}>
                <Layers3 size={18} />
              </span>
              <button
                className="text-button"
                onClick={() => edit(p)}
                aria-label={"Edit " + p.name + " plan"}
              >
                Edit plan
              </button>
            </div>
            <h2>{p.name}</h2>
            <strong>{money(p.amount)}</strong>
            <p>
              {p.cycle === "Trial"
                ? "Free evaluation"
                : p.cycle === "Annual"
                  ? "Per school, billed annually"
                  : "Per school, billed monthly"}
            </p>
            <button className="secondary" onClick={() => view(p)}>
              View {count} {count === 1 ? "school" : "schools"}{" "}
              <ArrowRight size={15} />
            </button>
          </section>
        );
      })}
    </div>
  );
}

export function PaymentLedger({
  payments,
  schools,
  open,
  school,
}: {
  payments: Payment[];
  schools: School[];
  open: Action;
  school?: School;
}) {
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState("All methods");
  const [page, setPage] = useState(0);
  const byId = new Map(schools.map((s) => [s.id, s]));
  const ledger = payments.filter((p) => !school || p.schoolId === school.id);
  const rows = ledger
    .filter(
      (p) =>
        (method === "All methods" || method === p.method) &&
        [byId.get(p.schoolId)?.name, p.reference, p.planName, p.method, p.id]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase().trim()),
    )
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (b.recordedAt ?? "").localeCompare(a.recordedAt ?? "") ||
        b.id.localeCompare(a.id),
    );
  const size = 7;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const index = Math.min(page, pages - 1);
  return (
    <section className="panel ledger">
      <div className="table-head">
        <h2>{school ? "Payment history" : "Payment ledger"}</h2>
        <div className="table-controls">
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Search payments"
              placeholder={school ? "Find reference…" : "School or reference…"}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </label>
          <Choice
            label="Filter payment methods"
            value={method}
            items={["All methods", "Bank transfer", "UPI", "Card", "Cash"]}
            onChange={(v) => {
              setMethod(v);
              setPage(0);
            }}
          />
        </div>
      </div>
      {rows.length > 0 ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Payment date</th>
                {!school && <th>School</th>}
                <th>Plan at payment</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Reference</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(index * size, (index + 1) * size).map((p) => {
                const owner = byId.get(p.schoolId);
                return (
                  <tr key={p.id}>
                    <td>{dateLabel(p.date)}</td>
                    {!school && (
                      <td>
                        {owner && (
                          <button
                            className="school-link"
                            onClick={() => open(owner)}
                          >
                            <SchoolMark school={owner} />
                            <span>
                              {owner.name}
                              <small>{owner.city}</small>
                            </span>
                          </button>
                        )}
                      </td>
                    )}
                    <td>{p.planName}</td>
                    <td>
                      <b>{money(p.amount)}</b>
                    </td>
                    <td>{p.method}</td>
                    <td>{p.reference || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">
          {ledger.length
            ? "No matching payments."
            : "No payments recorded yet."}
        </p>
      )}
      {rows.length > 0 && (
        <div className="table-foot">
          <span>
            {index * size + 1}–{Math.min((index + 1) * size, rows.length)} of{" "}
            {rows.length} payments
          </span>
          <div>
            <button
              className="round"
              aria-label="Previous payments"
              disabled={index === 0}
              onClick={() => setPage(index - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              {index + 1} / {pages}
            </span>
            <button
              className="round"
              aria-label="Next payments"
              disabled={index === pages - 1}
              onClick={() => setPage(index + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export function Revenue({
  schools,
  catalog,
  payments,
  open,
}: {
  schools: School[];
  catalog: PlanRecord[];
  payments: Payment[];
  open: Action;
}) {
  const received = receivedThisMonth(payments);
  const total = schools.reduce((n, s) => n + recurring(s, catalog), 0);
  return (
    <div className="workspace-stack">
      <div className="revenue-page">
        <RevenueChart schools={schools} catalog={catalog} />
        <section className="panel revenue-summary">
          <h2>Revenue by billing cycle</h2>
          <p className="muted">
            Annual subscriptions are spread across 12 months.
          </p>
          {plans.slice(0, 2).map((cycle) => (
            <div className="breakdown" key={cycle}>
              <span>{cycle} schools</span>
              <b>
                {money(
                  schools
                    .filter((s) => s.plan === cycle)
                    .reduce((n, s) => n + recurring(s, catalog), 0),
                )}{" "}
                / mo
              </b>
            </div>
          ))}
          <div className="breakdown">
            <b>Total MRR</b>
            <strong>{money(total)}</strong>
          </div>
          <div className="cash-summary">
            <CreditCard size={17} />
            <span>Payments received in December</span>
            <b>{money(received)}</b>
          </div>
        </section>
      </div>
      <PaymentLedger schools={schools} payments={payments} open={open} />
    </div>
  );
}

export function SchoolProfile({
  school,
  catalog,
  payments,
  edit,
  renew,
  remind,
  pay,
}: {
  school: School;
  catalog: PlanRecord[];
  payments: Payment[];
  edit: Action;
  renew: Action;
  remind: Action;
  pay: Action;
}) {
  const plan = planFor(school, catalog);
  return (
    <div className="workspace-stack">
      <div className="profile-grid">
        <section className="panel">
          <div className="table-head">
            <h2>School details</h2>
            <button className="text-button" onClick={() => edit(school)}>
              Edit school
            </button>
          </div>
          <dl className="fact-list">
            <div>
              <dt>School administrator</dt>
              <dd>{school.admin}</dd>
            </div>
            <div>
              <dt>City</dt>
              <dd>{school.city}</dd>
            </div>
            <div>
              <dt>Students</dt>
              <dd>{school.students.toLocaleString("en-IN")}</dd>
            </div>
            <div>
              <dt>School ID</dt>
              <dd>{school.id}</dd>
            </div>
          </dl>
        </section>
        <section className="panel">
          <div className="table-head">
            <h2>Current subscription</h2>
            <Badge value={status(school)} />
          </div>
          <dl className="fact-list">
            <div>
              <dt>Plan</dt>
              <dd>{plan.name}</dd>
            </div>
            <div>
              <dt>{plan.cycle} price</dt>
              <dd>{money(plan.amount)}</dd>
            </div>
            <div>
              <dt>{plan.cycle === "Trial" ? "Trial ends" : "Renewal date"}</dt>
              <dd>{dateLabel(school.renewal)}</dd>
            </div>
          </dl>
          <div className="profile-actions">
            <button className="primary" onClick={() => renew(school)}>
              <CalendarClock size={15} />
              {school.plan === "Trial"
                ? "Convert to paid"
                : "Renew subscription"}
            </button>
            <button className="secondary" onClick={() => remind(school)}>
              <Bell size={15} />
              Preview reminder
            </button>
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="table-head">
          <h2>Subscription history</h2>
        </div>
        {school.history?.length ? (
          <ol className="history-list">
            {school.history.map((entry) => (
              <li key={entry.id}>
                <span className="history-dot" />
                <div>
                  <b>
                    {entry.action} · {entry.planName}
                  </b>
                  <small>
                    {entry.previousRenewal
                      ? dateLabel(entry.previousRenewal) + " → "
                      : "Term ends "}
                    {dateLabel(entry.renewal)}
                  </small>
                </div>
                <time dateTime={entry.date}>{dateLabel(entry.date)}</time>
              </li>
            ))}
          </ol>
        ) : (
          <p className="form-note">
            Subscription changes and renewals will appear here.
          </p>
        )}
      </section>
      <div className="ledger-actions">
        <button className="primary" onClick={() => pay(school)}>
          <Plus size={16} /> Record payment
        </button>
      </div>
      <PaymentLedger
        schools={[school]}
        payments={payments}
        open={edit}
        school={school}
      />
    </div>
  );
}
