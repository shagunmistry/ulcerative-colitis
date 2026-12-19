import type { Entry } from "./types";

const KEY = "uc-tracker";
const VERSION = 1;

/**
 * Minimal storage surface so tests never need a DOM — localStorage satisfies
 * this structurally, and tests pass an in-memory or throwing fake.
 */
export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

interface Wrapped {
  v: number;
  entries: Entry[];
}

function isEntry(value: unknown): value is Entry {
  if (!value || typeof value !== "object") return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.date === "string" &&
    typeof e.stools === "number" &&
    typeof e.bristol === "number" &&
    (e.blood === 0 || e.blood === 1 || e.blood === 2) &&
    typeof e.pain === "number" &&
    typeof e.urgency === "number" &&
    typeof e.energy === "number" &&
    typeof e.medsTaken === "boolean" &&
    typeof e.note === "string"
  );
}

/** Corrupt/foreign JSON or a wrong version yields []; follows the Feedback.tsx pattern of safe defaults. */
export function loadEntries(storage: StorageLike): Entry[] {
  let raw: string | null;
  try {
    raw = storage.getItem(KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed) ||
    (parsed as Wrapped).v !== VERSION ||
    !Array.isArray((parsed as Wrapped).entries)
  ) {
    return [];
  }
  const entries = (parsed as Wrapped).entries.filter(isEntry);
  // Dedupe by date — last one in file order wins — then sort ascending.
  const byDate = new Map<string, Entry>();
  for (const e of entries) byDate.set(e.date, e);
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function saveEntries(storage: StorageLike, entries: Entry[]): void {
  try {
    const payload: Wrapped = { v: VERSION, entries };
    storage.setItem(KEY, JSON.stringify(payload));
  } catch {
    // Storage can fail in private browsing or when the quota is full — silently ignore.
  }
}

export function clearEntries(storage: StorageLike): void {
  try {
    storage.removeItem(KEY);
  } catch {
    // Same tolerance as save: a broken storage must never crash the app.
  }
}
