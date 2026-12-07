export const demoDate = "2026-12-07";
export const plans = ["Monthly", "Annual", "Trial"] as const;
export type Plan = (typeof plans)[number];
export type School = {
  id: string;
  name: string;
  city: string;
  admin: string;
  students: number;
  plan: Plan;
  planId?: string;
  history?: SubscriptionChange[];
  renewal: string;
};

export const price = { Monthly: 2200, Annual: 21600, Trial: 0 };
export const monthlyValue = (plan: Plan) =>
  plan === "Annual" ? price.Annual / 12 : price[plan];
export const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
export const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
export const daysUntil = (date: string) =>
  Math.round((Date.parse(date) - Date.parse(demoDate)) / 86400000);
export function status(school: School) {
  if (school.plan === "Trial") return "Trial";
  const days = daysUntil(school.renewal);
  if (days < 0) return "Overdue";
  return days <= 30 ? "Renewal due" : "Active";
}

const names = [
  "Swaralaya Music Academy",
  "Raga Music School",
  "Harmony Conservatory",
  "Sargam Institute",
  "Crescendo Music Studio",
  "Octave School of Music",
  "Raaga Collective",
  "Melody Arts Academy",
];
const roots = [
  "Cadence",
  "Svara",
  "Treble",
  "Rhythm",
  "Allegro",
  "Coda",
  "Lyric",
  "Tala",
  "Aria",
  "Resonance",
];
const suffixes = [
  "Music Academy",
  "Conservatory",
  "Music Studio",
  "School of Music",
];
const cities = [
  "Kozhikode",
  "Kochi",
  "Dubai",
  "Thrissur",
  "Bengaluru",
  "Chennai",
  "Pune",
  "Mumbai",
];
const admins = [
  "Anjali Menon",
  "Kiran Nair",
  "Aisha Mathew",
  "Arun Kumar",
  "Meera Iyer",
  "Rohan Das",
  "Leena Rao",
  "Vikram Shah",
];
const dates = [
  "2027-03-14",
  "2026-12-12",
  "2027-01-21",
  "2026-12-05",
  "2026-12-10",
  "2026-12-15",
  "2026-12-19",
  "2026-12-21",
];
export const seedSchools: School[] = Array.from({ length: 48 }, (_, i) => {
  const plan =
    i >= 44
      ? "Trial"
      : i === 0 || i === 2 || (i >= 12 && i <= 26)
        ? "Annual"
        : "Monthly";
  const renewal =
    dates[i] ??
    (i < 14
      ? [
          "2026-12-25",
          "2027-01-02",
          "2026-12-30",
          "2026-12-18",
          "2026-12-04",
          "2026-12-02",
        ][i - 8]
      : "2027-02-" + String(1 + (i % 27)).padStart(2, "0"));
  return {
    id: "UC-" + (1048 - i),
    name:
      names[i] ??
      roots[(i - 8) % roots.length] +
        " " +
        suffixes[Math.floor((i - 8) / roots.length)],
    city: cities[i % cities.length],
    admin: admins[i % admins.length],
    students: [312, 228, 190, 144][i] ?? 45 + ((i * 17) % 260),
    plan,
    renewal,
    history: [
      {
        id: "SUB-DEMO-" + i,
        date:
          plan === "Annual"
            ? shiftTerm(renewal, -12)
            : plan === "Trial"
              ? "2026-12-01"
              : "2026-11-01",
        action: plan === "Trial" ? "Trial started" : "Subscription started",
        planName: plan,
        renewal,
      },
    ],
  };
});

export type PlanRecord = {
  id: string;
  name: string;
  cycle: Plan;
  amount: number;
};
export type SubscriptionChange = {
  id: string;
  date: string;
  action: string;
  planName: string;
  previousRenewal?: string;
  renewal: string;
};
export const paymentMethods = ["Bank transfer", "UPI", "Card", "Cash"] as const;
export type Payment = {
  id: string;
  recordedAt?: string;
  schoolId: string;
  date: string;
  amount: number;
  planName: string;
  method: string;
  reference: string;
};
export const seedPlans: PlanRecord[] = plans.map((cycle) => ({
  id: cycle,
  name: cycle,
  cycle,
  amount: price[cycle],
}));
export function planFor(school: School, catalog: PlanRecord[]) {
  return (
    catalog.find((p) => p.id === (school.planId ?? school.plan)) ??
    seedPlans.find((p) => p.cycle === school.plan)!
  );
}
export function recurring(school: School, catalog: PlanRecord[]) {
  const plan = planFor(school, catalog);
  return plan.cycle === "Annual" ? plan.amount / 12 : plan.amount;
}

export function shiftTerm(date: string, months: number) {
  const [year, month, day] = date.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + months, 0));
  last.setUTCDate(Math.min(day, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}
export function nextRenewal(school: School, cycle: Plan) {
  const start =
    school.plan === "Trial" || school.renewal < demoDate
      ? demoDate
      : school.renewal;
  return shiftTerm(start, cycle === "Annual" ? 12 : 1);
}

export const seedPayments: Payment[] = seedSchools
  .filter((s) => s.plan !== "Trial")
  .map((school, i) => ({
    id: "PAY-" + (2048 - i),
    schoolId: school.id,
    amount: price[school.plan],
    planName: school.plan,
    date:
      school.plan === "Annual"
        ? shiftTerm(school.renewal, -12)
        : i % 5 === 0
          ? "2026-12-0" + (1 + (i % 7))
          : "2026-11-" + String(1 + (i % 28)).padStart(2, "0"),
    method: paymentMethods[i % 3],
    reference: "UC-DEMO-" + (7840 + i),
  }));

export function receivedThisMonth(payments: Payment[]) {
  return payments
    .filter((p) => p.date.startsWith(demoDate.slice(0, 7)))
    .reduce((sum, p) => sum + p.amount, 0);
}
const changeEvent = "unichord:records";
function collection<T extends { id: string }>(
  prefix: string,
  seed: T[],
  valid: (value: T) => boolean,
) {
  let previous = "";
  let items = seed;
  function read() {
    try {
      const entries: [string, string][] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(prefix))
          entries.push([key, localStorage.getItem(key) ?? ""]);
      }
      const snapshot = JSON.stringify(entries.sort());
      if (snapshot === previous) return items;
      const merged = new Map(seed.map((record) => [record.id, record]));
      for (const [key, raw] of entries) {
        try {
          const record: T = JSON.parse(raw);
          if (record && record.id === key.slice(prefix.length) && valid(record))
            merged.set(record.id, record);
        } catch {
          /* Ignore only the damaged record. */
        }
      }
      items = [...merged.values()];
      previous = snapshot;
      return items;
    } catch {
      return seed;
    }
  }
  function write(record: T) {
    if (!valid(record))
      throw new Error("Check the highlighted record details and try again.");
    localStorage.setItem(prefix + record.id, JSON.stringify(record));
    window.dispatchEvent(new Event(changeEvent));
  }
  return { read, write };
}
const dateValid = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));
const schoolRecords = collection(
  "unichord.school.v1.",
  seedSchools,
  (s) =>
    typeof s.name === "string" &&
    s.name.trim().length > 0 &&
    typeof s.admin === "string" &&
    typeof s.city === "string" &&
    Number.isInteger(s.students) &&
    s.students >= 0 &&
    plans.includes(s.plan) &&
    dateValid(s.renewal),
);
const planRecords = collection(
  "unichord.plan.v1.",
  seedPlans,
  (p) =>
    typeof p.name === "string" &&
    p.name.trim().length > 0 &&
    plans.includes(p.cycle) &&
    Number.isFinite(p.amount) &&
    (p.cycle === "Trial" ? p.amount === 0 : p.amount > 0),
);
const paymentRecords = collection(
  "unichord.payment.v1.",
  seedPayments,
  (p) =>
    typeof p.schoolId === "string" &&
    typeof p.planName === "string" &&
    typeof p.reference === "string" &&
    paymentMethods.some((m) => m === p.method) &&
    Number.isFinite(p.amount) &&
    p.amount > 0 &&
    dateValid(p.date) &&
    p.date <= demoDate,
);
export const readPlans = planRecords.read;
export const readPayments = paymentRecords.read;
let unsorted: School[] | undefined;
let sorted = seedSchools;
export function readSchools() {
  const records = schoolRecords.read();
  if (unsorted !== records) {
    sorted = [...records].sort((a, b) => b.id.localeCompare(a.id));
    unsorted = records;
  }
  return sorted;
}
export function subscribeSchools(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

export function newId(prefix: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return (
    prefix +
    "-" +
    Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  );
}
export function locked<T>(operation: () => T): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks)
    return navigator.locks.request("unichord-records", operation);
  return Promise.resolve().then(operation);
}
function assertCurrent<T>(current: T | undefined, expected: T | undefined) {
  if (JSON.stringify(current) !== JSON.stringify(expected))
    throw new Error(
      "This record changed in another tab. Reopen it to use the latest details.",
    );
}
export function savePlan(plan: PlanRecord, original?: PlanRecord) {
  const all = readPlans();
  assertCurrent(
    all.find((p) => p.id === plan.id),
    original,
  );
  if (
    all.some(
      (p) =>
        p.id !== plan.id &&
        p.name.toLowerCase() === plan.name.trim().toLowerCase(),
    )
  )
    throw new Error("A plan with this name already exists.");
  planRecords.write({ ...plan, name: plan.name.trim() });
}
export function saveSchool(school: School, original?: School) {
  const current = readSchools().find((s) => s.id === school.id);
  assertCurrent(current, original);
  const chosen = readPlans().find(
    (p) => p.id === (school.planId ?? school.plan),
  );
  if (!chosen) throw new Error("Choose an available plan.");
  const history = [...(current?.history ?? [])];
  const changedPlan = current && (current.planId ?? current.plan) !== chosen.id;
  if (!current || changedPlan || current.renewal !== school.renewal) {
    history.unshift({
      id: newId("SUB"),
      date: demoDate,
      action: !current
        ? "Registered"
        : changedPlan
          ? "Plan changed"
          : "Renewal date updated",
      planName: chosen.name,
      renewal: school.renewal,
      previousRenewal: current?.renewal,
    });
  }
  schoolRecords.write({
    ...school,
    plan: chosen.cycle,
    planId: chosen.id,
    history,
  });
}
export function renewSchool(original: School, selected: PlanRecord) {
  const current = readSchools().find((s) => s.id === original.id);
  assertCurrent(current, original);
  assertCurrent(
    readPlans().find((p) => p.id === selected.id),
    selected,
  );
  if (selected.cycle === "Trial")
    throw new Error("Choose a paid plan to renew.");
  const renewal = nextRenewal(original, selected.cycle);
  const entry = {
    id: newId("SUB"),
    date: demoDate,
    action: original.plan === "Trial" ? "Trial converted" : "Renewed",
    planName: selected.name,
    previousRenewal: original.renewal,
    renewal,
  };
  schoolRecords.write({
    ...original,
    plan: selected.cycle,
    planId: selected.id,
    renewal,
    history: [entry, ...(original.history ?? [])],
  });
}
export function recordPayment(payment: Payment) {
  if (!readSchools().some((s) => s.id === payment.schoolId))
    throw new Error("Choose a registered school.");
  const existing = readPayments().find((p) => p.id === payment.id);
  if (existing) {
    assertCurrent(existing, payment);
    return;
  }
  if (
    payment.reference &&
    readPayments().some(
      (p) =>
        p.schoolId === payment.schoolId &&
        p.reference.toLowerCase() === payment.reference.toLowerCase(),
    )
  )
    throw new Error("This school already has a payment with that reference.");
  paymentRecords.write(payment);
}
export function errorMessage(e: unknown) {
  if (e instanceof Error && !(e instanceof DOMException)) return e.message;
  return "Allow storage in this browser and try again.";
}
