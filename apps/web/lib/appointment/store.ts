import type { Entry } from "@/lib/tracker/types";
import type { Med, Question, Sheet } from "./types";

const VERSION = 1;

export const MEDS_KEY = "uc-meds";
export const QUESTIONS_KEY = "uc-questions";

/**
 * Minimal storage surface so tests never need a DOM — same contract as the
 * tracker store. localStorage satisfies this structurally.
 */
export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

interface Wrapped {
  v: number;
  items: unknown[];
}

function isMed(value: unknown): value is Med {
  if (!value || typeof value !== "object") return false;
  const m = value as Record<string, unknown>;
  return typeof m.name === "string" && typeof m.dose === "string";
}

function isQuestion(value: unknown): value is Question {
  if (!value || typeof value !== "object") return false;
  const q = value as Record<string, unknown>;
  return typeof q.text === "string";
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

function neverItem(_value: unknown): boolean {
  return false;
}

/** Corrupt/foreign JSON or a wrong version yields []; safe defaults like the tracker store. */
export function loadItems(key: string, storage: StorageLike): Array<Med | Question> {
  let raw: string | null;
  try {
    raw = storage.getItem(key);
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
    !Array.isArray((parsed as Wrapped).items)
  ) {
    return [];
  }
  const isItem = (key === MEDS_KEY ? isMed : key === QUESTIONS_KEY ? isQuestion : neverItem) as (
    v: unknown,
  ) => v is Med | Question;
  return (parsed as Wrapped).items.filter(isItem);
}

export function saveItems(key: string, storage: StorageLike, items: Array<Med | Question>): void {
  try {
    const payload: Wrapped = { v: VERSION, items };
    storage.setItem(key, JSON.stringify(payload));
  } catch {
    // Storage can fail in private browsing or when the quota is full — silently ignore.
  }
}

export function clearItems(key: string, storage: StorageLike): void {
  try {
    storage.removeItem(key);
  } catch {
    // Same tolerance as save: a broken storage must never crash the app.
  }
}

/** JSON export of everything the sheet needs. */
export function serialize(sheet: Sheet): string {
  return JSON.stringify(sheet);
}

/** Strict import: any malformed or foreign payload returns null. */
export function deserialize(text: string): Sheet | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const s = parsed as Record<string, unknown>;
  if (
    !Array.isArray(s.meds) ||
    !Array.isArray(s.questions) ||
    !Array.isArray(s.entries) ||
    !s.meds.every(isMed) ||
    !s.questions.every(isQuestion) ||
    !s.entries.every(isEntry)
  ) {
    return null;
  }
  return { meds: s.meds, questions: s.questions, entries: s.entries };
}
