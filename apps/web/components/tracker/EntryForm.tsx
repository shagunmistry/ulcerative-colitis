"use client";

import { useEffect, useState } from "react";
import type { Entry } from "@/lib/tracker/types";
import { NOTE_MAX, validateEntry, type EntryFormValues } from "@/lib/tracker/validate";

/** Local YYYY-MM-DD — date inputs want this format, ISO gives us UTC. */
export function localISODate(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const BRISTOL: { value: string; label: string }[] = [
  { value: "1", label: "1 — separate hard lumps" },
  { value: "2", label: "2 — lumpy sausage" },
  { value: "3", label: "3 — cracked sausage" },
  { value: "4", label: "4 — smooth sausage" },
  { value: "5", label: "5 — soft blobs" },
  { value: "6", label: "6 — mushy" },
  { value: "7", label: "7 — liquid" },
];

function Segmented({
  label,
  name,
  options,
  value,
  onChange,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm">{label}</legend>
      <div className="mt-1 inline-flex flex-wrap overflow-hidden rounded-md border border-[var(--rule)]">
        {options.map((opt) => (
          <label key={opt.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
              className="peer sr-only"
            />
            <span className="block border-r border-[var(--rule)] px-3 py-1.5 text-sm transition-colors last:border-r-0 peer-checked:bg-[var(--paper-deep)] peer-checked:text-[var(--source)] hover:text-[var(--source)]">
              {opt.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const SCALE03 = [
  { value: "0", label: "None" },
  { value: "1", label: "Mild" },
  { value: "2", label: "Moderate" },
  { value: "3", label: "Severe" },
];

export function EntryForm({
  today,
  existing,
  onSave,
}: {
  /** local YYYY-MM-DD for the outer page's "today" */
  today: string;
  existing?: Entry | null;
  onSave: (entry: Entry) => void;
}) {
  const [date, setDate] = useState(existing?.date ?? today);
  const [stools, setStools] = useState(String(existing?.stools ?? ""));
  const [bristol, setBristol] = useState(String(existing?.bristol ?? 5));
  const [blood, setBlood] = useState(String(existing?.blood ?? 0));
  const [pain, setPain] = useState(String(existing?.pain ?? 0));
  const [urgency, setUrgency] = useState(String(existing?.urgency ?? 0));
  const [energy, setEnergy] = useState(String(existing?.energy ?? 2));
  const [medsTaken, setMedsTaken] = useState(existing?.medsTaken ?? false);
  const [note, setNote] = useState(existing?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Load today's existing entry once storage is in (date may not be "today" yet).
  useEffect(() => {
    if (existing) {
      setDate(existing.date);
      setStools(String(existing.stools));
      setBristol(String(existing.bristol));
      setBlood(String(existing.blood));
      setPain(String(existing.pain));
      setUrgency(String(existing.urgency));
      setEnergy(String(existing.energy));
      setMedsTaken(existing.medsTaken);
      setNote(existing.note);
    }
  }, [existing]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const form: EntryFormValues = { date, stools, bristol, blood, pain, urgency, energy, medsTaken, note };
    const entry = validateEntry(form);
    if (!entry) {
      setError("Check the date and the numbers — stools 0–20, Bristol 1–7 — then save again.");
      setSaved(false);
      return;
    }
    setError(null);
    setSaved(true);
    onSave(entry);
  };

  return (
    <form onSubmit={submit} className="space-y-5" aria-label="Daily check-in">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          Date
          <input
            type="date"
            value={date}
            min="2000-01-01"
            max={today}
            required
            onChange={(e) => {
              setDate(e.target.value);
              setSaved(false);
            }}
            className="mt-1 block w-full max-w-xs rounded-md border border-[var(--rule)] bg-[var(--paper-deep)] px-2 py-1.5"
          />
        </label>
        <label className="block text-sm">
          Stools today (0–20)
          <input
            type="number"
            min={0}
            max={20}
            step={1}
            value={stools}
            required
            onChange={(e) => {
              setStools(e.target.value);
              setSaved(false);
            }}
            className="mt-1 block w-24 rounded-md border border-[var(--rule)] bg-[var(--paper-deep)] px-2 py-1.5"
          />
        </label>
      </div>

      <label className="block text-sm">
        Bristol type
        <select
          value={bristol}
          onChange={(e) => {
            setBristol(e.target.value);
            setSaved(false);
          }}
          className="mt-1 block w-full max-w-xs rounded-md border border-[var(--rule)] bg-[var(--paper-deep)] px-2 py-1.5"
        >
          {BRISTOL.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
        </select>
      </label>

      <Segmented
        label="Blood"
        name="blood"
        value={blood}
        onChange={(v) => {
          setBlood(v);
          setSaved(false);
        }}
        options={[
          { value: "0", label: "None" },
          { value: "1", label: "Trace" },
          { value: "2", label: "Lots" },
        ]}
      />
      <Segmented
        label="Tummy pain"
        name="pain"
        value={pain}
        onChange={(v) => {
          setPain(v);
          setSaved(false);
        }}
        options={SCALE03}
      />
      <Segmented
        label="Urgency"
        name="urgency"
        value={urgency}
        onChange={(v) => {
          setUrgency(v);
          setSaved(false);
        }}
        options={[
          { value: "0", label: "None" },
          { value: "1", label: "Some" },
          { value: "2", label: "Most" },
          { value: "3", label: "Always" },
        ]}
      />
      <Segmented
        label="Energy (3 = best)"
        name="energy"
        value={energy}
        onChange={(v) => {
          setEnergy(v);
          setSaved(false);
        }}
        options={[
          { value: "0", label: "None" },
          { value: "1", label: "Low" },
          { value: "2", label: "OK" },
          { value: "3", label: "Good" },
        ]}
      />

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={medsTaken}
          onChange={(e) => {
            setMedsTaken(e.target.checked);
            setSaved(false);
          }}
        />
        Took my medicines today
      </label>

      <label className="block text-sm">
        Note (optional)
        <textarea
          value={note}
          maxLength={NOTE_MAX}
          rows={3}
          onChange={(e) => {
            setNote(e.target.value);
            setSaved(false);
          }}
          className="mt-1 block w-full rounded-md border border-[var(--rule)] bg-[var(--paper-deep)] px-2 py-1.5"
        />
        <span className="mt-1 block text-xs text-[var(--ink-soft)]">
          {note.length}/{NOTE_MAX}
        </span>
      </label>

      <div className="flex items-center gap-3">
        <button type="submit" className="button">
          {existing ? "Update this day" : "Save today"}
        </button>
        {saved && <span className="text-sm text-[var(--ink-soft)]">Saved on this device.</span>}
        {error && (
          <span role="alert" className="text-sm text-[var(--source)]">
            {error}
          </span>
        )}
      </div>
    </form>
  );
}
