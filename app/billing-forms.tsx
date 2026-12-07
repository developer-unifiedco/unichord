"use client";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Choice } from "./controls";
import {
  dateLabel,
  demoDate,
  errorMessage,
  locked,
  money,
  newId,
  nextRenewal,
  paymentMethods,
  planFor,
  recordPayment,
  renewSchool,
  savePlan,
  type Plan,
  type PlanRecord,
  type School,
} from "./school-data";

function BillingForm({
  children,
  action,
  save,
  done,
}: {
  children: ReactNode;
  action: string;
  save: (data: FormData) => void;
  done: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      await locked(() => save(data));
      done();
    } catch (e) {
      setError(errorMessage(e));
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      {children}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="primary" type="submit" disabled={busy}>
        {busy ? "Saving…" : action}
      </button>
    </form>
  );
}

export function PlanForm({
  original,
  done,
}: {
  original?: PlanRecord;
  done: () => void;
}) {
  const [cycle, setCycle] = useState<Plan>(original?.cycle ?? "Monthly");
  return (
    <BillingForm
      action={original ? "Save plan" : "Create plan"}
      done={done}
      save={(data) => {
        const name = String(data.get("name") ?? "").trim();
        if (!name) throw new Error("Enter a plan name.");
        savePlan(
          {
            id: original?.id ?? newId("PLAN"),
            name,
            cycle,
            amount: cycle === "Trial" ? 0 : Number(data.get("amount")),
          },
          original,
        );
      }}
    >
      <label>
        Plan name
        <input
          name="name"
          required
          maxLength={50}
          autoComplete="off"
          defaultValue={original?.name}
          placeholder="e.g. Studio Plus"
        />
      </label>
      <div className="field">
        <span>Billing cycle</span>
        {original ? (
          <b>{original.cycle}</b>
        ) : (
          <Choice
            label="Billing cycle"
            items={["Monthly", "Annual"]}
            value={cycle}
            onChange={(v) => setCycle(v as Plan)}
          />
        )}
      </div>
      {cycle !== "Trial" && (
        <label>
          Price per {cycle === "Annual" ? "year" : "month"} (₹)
          <input
            type="number"
            name="amount"
            required
            min="0.01"
            step="0.01"
            max="99999999"
            defaultValue={original?.amount}
          />
        </label>
      )}
      {original && (
        <p className="form-note">
          {cycle === "Trial"
            ? "Trial schools use the platform free of charge."
            : "The new price applies to assigned schools. Previously recorded payments keep their original amounts."}
        </p>
      )}
    </BillingForm>
  );
}

export function RenewalForm({
  school,
  catalog,
  done,
}: {
  school: School;
  catalog: PlanRecord[];
  done: () => void;
}) {
  const paid = catalog.filter((p) => p.cycle !== "Trial");
  const [id, setId] = useState(
    school.plan === "Trial" ? paid[0].id : planFor(school, catalog).id,
  );
  const selected = paid.find((p) => p.id === id)!;
  return (
    <BillingForm
      action={
        school.plan === "Trial" ? "Activate subscription" : "Confirm renewal"
      }
      done={done}
      save={() => renewSchool(school, selected)}
    >
      <p className="form-note">{school.name}</p>
      <div className="field">
        <span>Plan for the new term</span>
        <Choice
          label="Renewal plan"
          value={id}
          items={paid.map((p) => p.id)}
          getLabel={(value) => paid.find((p) => p.id === value)?.name ?? value}
          onChange={setId}
          searchable={paid.length > 7}
        />
      </div>
      <dl className="fact-list">
        <div>
          <dt>Current expiry</dt>
          <dd>{dateLabel(school.renewal)}</dd>
        </div>
        <div>
          <dt>Next renewal</dt>
          <dd>{dateLabel(nextRenewal(school, selected.cycle))}</dd>
        </div>
        <div>
          <dt>Term price</dt>
          <dd>{money(selected.amount)}</dd>
        </div>
      </dl>
      <p className="form-note">
        This updates the subscription term. Record the payment when you receive
        it.
      </p>
    </BillingForm>
  );
}

export function PaymentForm({
  schools,
  catalog,
  school,
  done,
}: {
  schools: School[];
  catalog: PlanRecord[];
  school?: School;
  done: () => void;
}) {
  const [schoolId, setSchoolId] = useState(school?.id ?? "");
  const selected = schools.find((s) => s.id === schoolId);
  const [billedId, setBilledId] = useState("");
  const paidPlans = catalog.filter((p) => p.cycle !== "Trial");
  const suggested = selected ? planFor(selected, catalog).id : "";
  const plan = paidPlans.find((p) => p.id === (billedId || suggested));
  const [method, setMethod] = useState<string>(paymentMethods[0]);
  const [receipt] = useState(() => ({
    id: newId("PAY"),
    recordedAt: new Date().toISOString(),
  }));
  return (
    <BillingForm
      action="Record payment"
      done={done}
      save={(data) => {
        if (!selected) throw new Error("Select a school for this payment.");
        if (!plan) throw new Error("Choose the plan that was billed.");
        recordPayment({
          ...receipt,
          schoolId: selected.id,
          date: String(data.get("paidOn")),
          amount: Number(data.get("amount")),
          planName: plan.name,
          method,
          reference: String(data.get("reference") ?? "").trim(),
        });
      }}
    >
      {school ? (
        <p className="form-note">{school.name}</p>
      ) : (
        <div className="field">
          <span>School</span>
          <Choice
            label="School"
            value={schoolId}
            items={schools.map((s) => s.id)}
            searchable
            getLabel={(id) => {
              const item = schools.find((s) => s.id === id);
              return item
                ? item.name + " · " + item.city + " · " + item.id
                : "Choose a school";
            }}
            onChange={(id) => {
              setSchoolId(id);
              setBilledId("");
            }}
          />
        </div>
      )}
      {selected && (
        <div className="field">
          <span>Billed plan</span>
          <Choice
            label="Billed plan"
            value={plan?.id ?? ""}
            items={paidPlans.map((p) => p.id)}
            getLabel={(id) =>
              paidPlans.find((p) => p.id === id)?.name ?? "Choose a plan"
            }
            searchable={paidPlans.length > 7}
            onChange={setBilledId}
          />
        </div>
      )}
      <div className="form-pair">
        <label>
          Amount (₹)
          <input
            key={schoolId + "-" + plan?.id}
            name="amount"
            type="number"
            defaultValue={plan?.amount || ""}
            min="0.01"
            max="99999999"
            step="0.01"
            required
          />
        </label>
        <label>
          Payment date
          <input
            name="paidOn"
            type="date"
            required
            defaultValue={demoDate}
            max={demoDate}
          />
        </label>
      </div>
      <div className="field">
        <span>Payment method</span>
        <Choice
          label="Payment method"
          items={paymentMethods}
          value={method}
          onChange={setMethod}
        />
      </div>
      <label>
        Reference (optional)
        <input
          name="reference"
          maxLength={80}
          autoComplete="off"
          placeholder="Bank or receipt reference"
        />
      </label>
    </BillingForm>
  );
}

export function Reminder({
  school,
  plan,
}: {
  school: School;
  plan: PlanRecord;
}) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const overdue = school.renewal < demoDate;
  const text = `Hello ${school.admin},\n\n${school.name}’s ${plan.name} ${plan.cycle === "Trial" ? "trial" : "subscription"} ${overdue ? "expired on" : "expires on"} ${dateLabel(school.renewal)}. ${plan.cycle === "Trial" ? "Please contact UniChord to choose a paid plan." : "The renewal amount is " + money(plan.amount) + ". Please contact UniChord to renew your subscription."}\n\nUniChord`;
  return (
    <div className="reminder-preview">
      <label>
        Message to {school.admin}
        <textarea readOnly ref={field} value={text} rows={7} />
      </label>
      <p className="form-note">
        Preview only. You can copy this message to share with the school.
      </p>
      <button
        className="primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          } catch {
            field.current?.focus();
            field.current?.select();
            setManual(true);
          }
        }}
      >
        {copied ? "Copied" : "Copy reminder"}
      </button>
      <span role="status">
        {manual ? "Message selected. Use your device’s copy command." : ""}
      </span>
    </div>
  );
}
