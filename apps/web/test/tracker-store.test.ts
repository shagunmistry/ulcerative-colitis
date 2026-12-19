import { describe, expect, it } from "vitest";
import { loadEntries, saveEntries, clearEntries, type StorageLike } from "../lib/tracker/store";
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

const entry = (date: string, overrides: Partial<Entry> = {}): Entry => ({
  date,
  stools: 2,
  bristol: 5,
  blood: 0,
  pain: 0,
  urgency: 0,
  energy: 3,
  medsTaken: true,
  note: "",
  ...overrides,
});

describe("loadEntries / saveEntries round-trip", () => {
  it("saves and reloads entries unchanged (sorted by date ascending)", () => {
    const s = fakeStorage();
    const entries = [
      entry("2026-03-05", { stools: 4 }),
      entry("2026-03-01"),
      entry("2026-03-03", { note: "hi" }),
    ];
    saveEntries(s, entries);
    expect(JSON.parse(s.data.get("uc-tracker")!)).toEqual({ v: 1, entries });
    expect(loadEntries(s)).toEqual([entry("2026-03-01"), entry("2026-03-03", { note: "hi" }), entry("2026-03-05", { stools: 4 })]);
  });

  it("returns [] when nothing is stored", () => {
    expect(loadEntries(fakeStorage())).toEqual([]);
  });

  it("returns [] on corrupt JSON", () => {
    const s = fakeStorage({ "uc-tracker": "{not json!!" });
    expect(loadEntries(s)).toEqual([]);
  });

  it("returns [] on foreign shapes: wrong version, plain array, string, null payload", () => {
    expect(loadEntries(fakeStorage({ "uc-tracker": '{"v":2,"entries":[]}' }))).toEqual([]);
    expect(loadEntries(fakeStorage({ "uc-tracker": "[]" }))).toEqual([]);
    expect(loadEntries(fakeStorage({ "uc-tracker": '"hello"' }))).toEqual([]);
    expect(loadEntries(fakeStorage({ "uc-tracker": '{"v":1,"entries":"nope"}' }))).toEqual([]);
    expect(loadEntries(fakeStorage({ "uc-tracker": '{"entries":[]}' }))).toEqual([]);
  });

  it("dedupes by date — last one in file order wins", () => {
    const s = fakeStorage();
    const raw = {
      v: 1,
      entries: [
        entry("2026-03-01", { stools: 1 }),
        entry("2026-03-02", { stools: 9 }),
        entry("2026-03-01", { stools: 5, note: "later wins" }),
      ],
    };
    s.setItem("uc-tracker", JSON.stringify(raw));
    const loaded = loadEntries(s);
    expect(loaded).toHaveLength(2);
    expect(loaded[0]).toEqual(entry("2026-03-01", { stools: 5, note: "later wins" }));
    expect(loaded[1]).toEqual(entry("2026-03-02", { stools: 9 }));
  });

  it("ignores stored entries that are not valid Entry objects", () => {
    const s = fakeStorage();
    s.setItem(
      "uc-tracker",
      JSON.stringify({ v: 1, entries: [entry("2026-03-01"), { junk: true }, null, { date: "2026-03-02" }] }),
    );
    expect(loadEntries(s)).toEqual([entry("2026-03-01")]);
  });
});

describe("saveEntries resilience", () => {
  it("does not throw when setItem throws (quota/private mode)", () => {
    expect(() => saveEntries(throwingStorage(), [entry("2026-03-01")])).not.toThrow();
  });

  it("does not throw when storage throws on read", () => {
    expect(() => loadEntries(throwingStorage())).not.toThrow();
  });
});

describe("clearEntries", () => {
  it("removes the key", () => {
    const s = fakeStorage();
    saveEntries(s, [entry("2026-03-01")]);
    expect(s.data.has("uc-tracker")).toBe(true);
    clearEntries(s);
    expect(s.data.has("uc-tracker")).toBe(false);
    expect(loadEntries(s)).toEqual([]);
  });

  it("is safe on throwing storage", () => {
    expect(() => clearEntries(throwingStorage())).not.toThrow();
  });
});
