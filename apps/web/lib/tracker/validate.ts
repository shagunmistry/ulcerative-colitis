import type { Entry } from "./types";

/**
 * Pure form-to-Entry validation. The form holds raw strings (what inputs give
 * us); the store wants typed numbers. Anything out of range, non-integer, or a
 * date that is not a real calendar date rejects the whole form with null —
 * the UI never saves a half-valid Entry. The note is hard-clamped to 500
 * chars here so even a bypassed maxLength cannot store a longer one.
 */
export interface EntryFormValues {
  date: string;
  stools: string;
  bristol: string;
  blood: string;
  pain: string;
  urgency: string;
  energy: string;
  medsTaken: boolean;
  note: string;
}

export const NOTE_MAX = 500;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isCalendarDate(date: string): boolean {
  if (!DATE_RE.test(date)) return false;
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, (m ?? 1) - 1, d!));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m! - 1 &&
    dt.getUTCDate() === d
  );
}

/** Integer within [min, max]; "" or anything else is invalid. */
function intInRange(raw: string, min: number, max: number): number | null {
  if (!/^-?\d+$/.test(raw)) return null;
  const n = Number(raw);
  if (n < min || n > max) return null;
  return n;
}

export function validateEntry(form: EntryFormValues): Entry | null {
  if (!isCalendarDate(form.date)) return null;
  const stools = intInRange(form.stools, 0, 20);
  if (stools === null) return null;
  const bristol = intInRange(form.bristol, 1, 7);
  if (bristol === null) return null;
  const blood = intInRange(form.blood, 0, 2);
  if (blood === null) return null;
  const pain = intInRange(form.pain, 0, 3);
  if (pain === null) return null;
  const urgency = intInRange(form.urgency, 0, 3);
  if (urgency === null) return null;
  const energy = intInRange(form.energy, 0, 3);
  if (energy === null) return null;
  if (typeof form.medsTaken !== "boolean") return null;
  return {
    date: form.date,
    stools,
    bristol,
    blood: blood as Entry["blood"],
    pain: pain as Entry["pain"],
    urgency: urgency as Entry["urgency"],
    energy: energy as Entry["energy"],
    medsTaken: form.medsTaken,
    note: form.note.slice(0, NOTE_MAX),
  };
}
