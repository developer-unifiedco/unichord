"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, X } from "./icons";
import {
  demoDate,
  errorMessage,
  newId,
  shiftTerm,
  type PlanRecord,
  type School,
} from "./school-data";

export function Choice({
  label,
  value,
  items,
  onChange,
  searchable = false,
  getLabel = (item) => item,
}: {
  label: string;
  value: string;
  items: readonly string[];
  searchable?: boolean;
  getLabel?: (item: string) => string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [placeAbove, setPlaceAbove] = useState(false);
  const [active, setActive] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const visible = items.filter((item) =>
    getLabel(item).toLowerCase().includes(query.trim().toLowerCase()),
  );
  function show() {
    const rect = anchor.current?.getBoundingClientRect();
    setPlaceAbove(
      Boolean(
        rect &&
          window.innerHeight - rect.bottom <
            Math.min(items.length * 38 + 48, 275) &&
          rect.top > window.innerHeight - rect.bottom,
      ),
    );
    setQuery("");
    setActive(Math.max(0, items.indexOf(value)));
    setOpen(true);
  }
  function dismiss(restore = true) {
    setOpen(false);
    if (restore) anchor.current?.focus();
  }
  function choose(index: number) {
    if (!visible[index]) return;
    onChange(visible[index]);
    dismiss();
  }
  useEffect(() => {
    if (!open) return;
    if (searchable) search.current?.focus();
    else list.current?.focus();
    const outside = (e: PointerEvent) => {
      if (!anchor.current?.parentElement?.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, searchable]);
  useEffect(() => {
    if (open)
      document
        .getElementById(id + "-" + active)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, id]);
  function onListKey(e: KeyboardEvent) {
    if (!visible.length && !["Escape", "Tab"].includes(e.key)) {
      if (e.key === "Enter") e.preventDefault();
      return;
    }
    if (
      searchable &&
      (e.key.length === 1 || e.key === "Home" || e.key === "End")
    )
      return;
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        dismiss();
        break;
      case "ArrowDown":
        e.preventDefault();
        setActive((active + 1) % visible.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((active - 1 + visible.length) % visible.length);
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(visible.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      default:
        if (e.key.length === 1) {
          const found = visible.findIndex((i) =>
            getLabel(i).toLowerCase().startsWith(e.key.toLowerCase()),
          );
          if (found >= 0) setActive(found);
        }
    }
  }
  return (
    <span
      className="choice-wrap"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={anchor}
        type="button"
        className="choice"
        aria-label={label + ", " + getLabel(value)}
        aria-haspopup="listbox"
        aria-controls={id}
        aria-expanded={open}
        onClick={() => (open ? dismiss() : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            show();
          }
        }}
      >
        {getLabel(value)}
        <ChevronDown size={14} />
      </button>
      {open && (
        <div
          className="choices"
          data-above={placeAbove || undefined}
          onKeyDown={onListKey}
        >
          {searchable && (
            <input
              ref={search}
              role="combobox"
              aria-label={"Search " + label.toLowerCase()}
              aria-expanded="true"
              aria-controls={id}
              aria-activedescendant={
                visible.length ? id + "-" + active : undefined
              }
              placeholder="Type to search…"
              defaultValue=""
              onInput={(e) => {
                setQuery(e.currentTarget.value);
                setActive(0);
              }}
            />
          )}
          <div
            id={id}
            ref={list}
            role="listbox"
            aria-label={label}
            tabIndex={-1}
            aria-activedescendant={
              visible.length ? id + "-" + active : undefined
            }
          >
            {visible.map((item, i) => (
              <div
                key={item}
                id={id + "-" + i}
                role="option"
                aria-selected={value === item}
                data-highlighted={i === active || undefined}
                className="choice-item"
                onPointerDown={(e) => e.preventDefault()}
                onPointerMove={() => setActive(i)}
                onClick={() => choose(i)}
              >
                {getLabel(item)}
                {value === item && <Check size={14} />}
              </div>
            ))}
          </div>
          {!visible.length && <p className="empty">No matches.</p>}
        </div>
      )}
    </span>
  );
}

export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
    >
      <div className="modal-body">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close dialog" className="round" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function SchoolForm({
  school,
  catalog,
  submit,
}: {
  school?: School;
  catalog: PlanRecord[];
  submit: (record: School) => Promise<void>;
}) {
  const [plan, setPlan] = useState(school?.planId ?? school?.plan ?? "Trial");
  const selected =
    catalog.find((p) => p.id === plan) ??
    catalog.find((p) => p.cycle === school?.plan) ??
    catalog[0];
  const [expiry, setExpiry] = useState(school?.renewal ?? "2026-12-21");
  const [customDate, setCustomDate] = useState(false);
  const [recordId] = useState(() => school?.id ?? newId("UC-N"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const text = (key: string) => String(data.get(key) ?? "").trim();
        if (!text("name") || !text("city") || !text("admin")) {
          setError("Enter a school name, city and administrator.");
          return;
        }
        try {
          setBusy(true);
          await submit({
            id: recordId,
            name: text("name"),
            city: text("city"),
            admin: text("admin"),
            students: Number(data.get("students")),
            plan: selected.cycle,
            planId: plan,
            renewal: text("renewal"),
          });
        } catch (e) {
          setError(errorMessage(e));
          setBusy(false);
        }
      }}
    >
      <label>
        School name
        <input
          name="name"
          autoComplete="organization"
          maxLength={100}
          required
          defaultValue={school?.name}
          placeholder="e.g. Raaga Music Academy"
        />
      </label>
      <div className="form-pair">
        <label>
          City
          <input
            name="city"
            autoComplete="address-level2"
            maxLength={60}
            required
            defaultValue={school?.city}
          />
        </label>
        <label>
          Students
          <input
            name="students"
            type="number"
            min="0"
            max="99999"
            required
            defaultValue={school?.students ?? 0}
          />
        </label>
      </div>
      <label>
        School administrator
        <input
          name="admin"
          autoComplete="name"
          required
          maxLength={80}
          defaultValue={school?.admin}
        />
      </label>
      <div className="form-pair">
        <div className="field">
          <span>Subscription plan</span>
          <Choice
            label="Subscription plan"
            value={plan}
            items={catalog.map((p) => p.id)}
            getLabel={(id) => catalog.find((p) => p.id === id)?.name ?? id}
            searchable={catalog.length > 7}
            onChange={(id) => {
              setPlan(id);
              const cycle = catalog.find((p) => p.id === id)?.cycle;
              if (!school && !customDate)
                setExpiry(
                  cycle === "Trial"
                    ? "2026-12-21"
                    : shiftTerm(demoDate, cycle === "Annual" ? 12 : 1),
                );
            }}
          />
        </div>
        <label>
          {selected.cycle === "Trial" ? "Trial ends" : "Renewal date"}
          <input
            name="renewal"
            type="date"
            required
            value={expiry}
            onChange={(e) => {
              setExpiry(e.target.value);
              setCustomDate(true);
            }}
            min={school ? undefined : demoDate}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={busy}>
        {school ? "Save changes" : "Register school"}
      </button>
    </form>
  );
}
