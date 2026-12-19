import { describe, expect, it } from "vitest";
import { TOPICS, topicHref } from "@uc/evidence";
import {
  clearItems,
  deserialize,
  loadItems,
  saveItems,
  serialize,
  type StorageLike,
} from "../lib/appointment/store";
import type { Med, Question } from "../lib/appointment/types";
import type { Entry } from "../lib/tracker/types";

/** Minimal in-memory fake so tests never touch a DOM. */
function fakeStorage(initial: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

/** Throwing fake — simulates private browsing / quota exceeded. */
function throwingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error("unavailable");
    },
    setItem: () => {
      throw new Error("QuotaExceeded");
    },
    removeItem: () => {
      throw new Error("unavailable");
    },
  };
}

const med = (name: string, overrides: Partial<Med> = {}): Med => ({ name, dose: "400 mg", ...overrides });
const question = (text: string): Question => ({ text });
const entry = (date: string): Entry => ({
  date,
  stools: 2,
  bristol: 5,
  blood: 0,
  pain: 0,
  urgency: 0,
  energy: 3,
  medsTaken: true,
  note: "",
});

describe("meds store", () => {
  it("round-trips meds under key uc-meds with { v, items } shape", () => {
    const s = fakeStorage();
    const meds = [med("Mesalazine"), med("Prednisolone", { dose: "5 mg" })];
    saveItems("uc-meds", s, meds);
    expect(JSON.parse(s.data.get("uc-meds")!)).toEqual({ v: 1, items: meds });
    expect(loadItems("uc-meds", s)).toEqual(meds);
  });
});

describe("questions store", () => {
  it("round-trips questions under key uc-questions", () => {
    const s = fakeStorage();
    const questions = [question("What is my current extent of disease?")];
    saveItems("uc-questions", s, questions);
    expect(JSON.parse(s.data.get("uc-questions")!)).toEqual({ v: 1, items: questions });
    expect(loadItems("uc-questions", s)).toEqual(questions);
  });
});

describe("store tolerance", () => {
  it("returns [] for corrupt JSON", () => {
    expect(loadItems("uc-meds", fakeStorage({ "uc-meds": "{not json" }))).toEqual([]);
    expect(loadItems("uc-questions", fakeStorage({ "uc-questions": "{not json" }))).toEqual([]);
  });

  it("returns [] for foreign JSON, wrong version, or non-array items", () => {
    expect(loadItems("uc-meds", fakeStorage({ "uc-meds": JSON.stringify({ hello: "world" }) }))).toEqual([]);
    expect(loadItems("uc-meds", fakeStorage({ "uc-meds": JSON.stringify({ v: 99, items: [] }) }))).toEqual([]);
    expect(loadItems("uc-meds", fakeStorage({ "uc-meds": JSON.stringify({ v: 1, items: "nope" }) }))).toEqual([]);
    expect(loadItems("uc-meds", fakeStorage({ "uc-meds": JSON.stringify([1, 2]) }))).toEqual([]);
  });

  it("filters malformed items out of a valid envelope", () => {
    const raw = JSON.stringify({ v: 1, items: [{ name: "ok", dose: "1" }, { name: 5 }, "junk"] });
    expect(loadItems("uc-meds", fakeStorage({ "uc-meds": raw }))).toEqual([{ name: "ok", dose: "1" }]);
  });

  it("returns [] when nothing is stored or storage throws", () => {
    expect(loadItems("uc-meds", fakeStorage())).toEqual([]);
    expect(loadItems("uc-meds", throwingStorage())).toEqual([]);
  });

  it("never throws on save/clear against throwing storage", () => {
    const s = throwingStorage();
    expect(() => saveItems("uc-meds", s, [med("x")])).not.toThrow();
    expect(() => clearItems("uc-meds", s)).not.toThrow();
  });

  it("clear removes the key", () => {
    const s = fakeStorage({ "uc-meds": JSON.stringify({ v: 1, items: [] }) });
    clearItems("uc-meds", s);
    expect(s.data.has("uc-meds")).toBe(false);
  });
});

describe("serialize / deserialize", () => {
  const sheet = {
    meds: [med("Mesalazine")],
    questions: [question("Should I be on a maintenance medicine?")],
    entries: [entry("2026-12-01")],
  };

  it("round-trips a Sheet through serialize → deserialize", () => {
    expect(deserialize(serialize(sheet))).toEqual(sheet);
  });

  it("round-trips an empty sheet", () => {
    const empty = { meds: [], questions: [], entries: [] };
    expect(deserialize(serialize(empty))).toEqual(empty);
  });

  it("returns null for garbage", () => {
    expect(deserialize("")).toBeNull();
    expect(deserialize("{not json")).toBeNull();
    expect(deserialize("42")).toBeNull();
    expect(deserialize("null")).toBeNull();
  });

  it("returns null for foreign JSON", () => {
    expect(deserialize(JSON.stringify({ hello: "world" }))).toBeNull();
    expect(deserialize(JSON.stringify({ foo: [], bar: [], baz: [] }))).toBeNull();
  });

  it("returns null for malformed members (wrong shapes, non-arrays)", () => {
    expect(deserialize(JSON.stringify({ meds: "no", questions: [], entries: [] }))).toBeNull();
    expect(deserialize(JSON.stringify({ meds: [{ name: 1, dose: "x" }], questions: [], entries: [] }))).toBeNull();
    expect(deserialize(JSON.stringify({ meds: [], questions: [{ text: 3 }], entries: [] }))).toBeNull();
    expect(
      deserialize(JSON.stringify({ meds: [], questions: [], entries: [{ date: "2026-01-01" }] })),
    ).toBeNull();
  });
});

describe("suggested questions link to real topics", () => {
  // The suggested-question array lives with the component but the topic ids it
  // cites must exist in @uc/evidence — import the ids via the module under test.
  it("every SUGGESTED_QUESTIONS href points at a real TOPICS id", async () => {
    const { SUGGESTED_QUESTIONS } = await import("../components/tracker/AppointmentSheet");
    expect(SUGGESTED_QUESTIONS.length).toBeGreaterThanOrEqual(5);
    const ids = new Set(TOPICS.map((t) => topicHref(t)));
    for (const q of SUGGESTED_QUESTIONS) {
      expect(ids.has(q.href)).toBe(true);
    }
  });
});
