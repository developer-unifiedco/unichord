"use client";
import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "../icons";
import { Choice } from "../controls";
export type Column<T> = [string, (row: T) => ReactNode];
export function Table<T extends { id: string }>({
  title,
  rows,
  cols,
  search,
  empty = "No records yet.",
  tools,
  limit = 7,
}: {
  title: string;
  rows: T[];
  cols: Column<T>[];
  search: (r: T) => string;
  empty?: string;
  tools?: ReactNode;
  limit?: number;
}) {
  const [query, setQuery] = useState(""),
    [page, setPage] = useState(0);
  const needle = query.trim().toLowerCase(),
    filtered = needle
      ? rows.filter((r) => search(r).toLowerCase().includes(needle))
      : rows;
  const last = Math.max(0, Math.ceil(filtered.length / limit) - 1),
    current = Math.min(last, page),
    offset = current * limit;
  return (
    <section className="panel ledger campus-table">
      <div className="table-head">
        <h2>{title}</h2>
        <div className="table-controls">
          {tools}
          <label className="search">
            <Search size={15} />
            <input
              aria-label={"Search " + title.toLowerCase()}
              placeholder="Search…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </label>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {cols.map(([name]) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.slice(offset, offset + limit).map((r) => (
              <tr key={r.id}>
                {cols.map(([name, render]) => (
                  <td key={name}>{render(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && (
        <p className="empty">{needle ? "No matching records." : empty}</p>
      )}
      <div className="table-foot">
        <small>
          {filtered.length ? offset + 1 : 0}–
          {Math.min(offset + limit, filtered.length)} of {filtered.length}
        </small>
        <div>
          <button
            className="round"
            aria-label={"Previous page of " + title}
            disabled={!current}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            className="round"
            aria-label={"Next page of " + title}
            disabled={current >= last}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
export function Filter({
  label,
  items,
  value,
  set,
}: {
  label: string;
  items: string[];
  value: string;
  set: (v: string) => void;
}) {
  return (
    <Choice
      label={label}
      items={items}
      value={value}
      onChange={set}
      searchable={items.length > 7}
    />
  );
}
export function Facts({
  title,
  values,
  children,
}: {
  title: string;
  values: [string, ReactNode][];
  children?: ReactNode;
}) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      <dl className="fact-list">
        {values.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  );
}
export function Numbers({ items }: { items: [string, string | number][] }) {
  return (
    <div className="campus-numbers">
      {items.map(([k, v]) => (
        <div className="panel" key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
