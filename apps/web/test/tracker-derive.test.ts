import { describe, expect, it } from "vitest";
import { summarise, selfCheck, redFlags } from "../lib/tracker/derive";
import type { Entry } from "../lib/tracker/types";

/**
 * All windowing in derive.ts anchors "the last N days" on the most recent
 * entry's date (the data's own "today"), so these tests are deterministic.
 */

const entry = (date: string, overrides: Partial<Entry> = {}): Entry => ({
  date,
  stools: 3,
  bristol: 5,
  blood: 0,
  pain: 0,
  urgency: 0,
  energy: 3,
  medsTaken: true,
  note: "",
  ...overrides,
});

describe("summarise", () => {
  it("computes exact numbers on a 30-day fixture (by hand: see comments)", () => {
    // Four identical days: stools 4, pain 1, blood 0, urgency 1, energy 2.
    // avgStools = 4, worstBlood = 0, avgPain = 1.
    // severity = stools + pain + blood*2 + urgency - energy/2 = 4+1+0+1-1 = 5 per day.
    // first half avg 5, second half avg 5 → trend "flat".
    const entries = [
      entry("2026-03-01", { stools: 4, pain: 1, urgency: 1, energy: 2 }),
      entry("2026-03-05", { stools: 4, pain: 1, urgency: 1, energy: 2 }),
      entry("2026-03-10", { stools: 4, pain: 1, urgency: 1, energy: 2 }),
      entry("2026-03-15", { stools: 4, pain: 1, urgency: 1, energy: 2 }),
    ];
    expect(summarise(entries)).toEqual({ avgStools: 4, worstBlood: 0, avgPain: 1, trend: "flat" });
  });

  it("detects a better trend (severity falls across the window)", () => {
    // sev: 03-01: 8+3+4+3-0 = 18; 03-02: 7+2+4+2-0.5 = 14.5  (first half avg 16.25)
    //      03-03: 3+0+0+0-1.5 = 1.5; 03-04: 2+0+0+0-1.5 = 0.5 (second half avg 1)
    // avgStools = (8+7+3+2)/4 = 5, worstBlood = 2, avgPain = (3+2+0+0)/4 = 1.25
    const entries = [
      entry("2026-03-01", { stools: 8, pain: 3, blood: 2, urgency: 3, energy: 0 }),
      entry("2026-03-02", { stools: 7, pain: 2, blood: 2, urgency: 2, energy: 1 }),
      entry("2026-03-03", { stools: 3, pain: 0, blood: 0, urgency: 0, energy: 3 }),
      entry("2026-03-04", { stools: 2, pain: 0, blood: 0, urgency: 0, energy: 3 }),
    ];
    expect(summarise(entries)).toEqual({ avgStools: 5, worstBlood: 2, avgPain: 1.25, trend: "better" });
  });

  it("detects a worse trend when the same days appear in reverse order", () => {
    const entries = [
      entry("2026-03-01", { stools: 2, pain: 0, blood: 0, urgency: 0, energy: 3 }),
      entry("2026-03-02", { stools: 3, pain: 0, blood: 0, urgency: 0, energy: 3 }),
      entry("2026-03-03", { stools: 7, pain: 2, blood: 2, urgency: 2, energy: 1 }),
      entry("2026-03-04", { stools: 8, pain: 3, blood: 2, urgency: 3, energy: 0 }),
    ];
    expect(summarise(entries).trend).toBe("worse");
  });

  it("honours the days parameter", () => {
    // days=15 anchored on the newest entry (2026-03-20) excludes 2026-03-01.
    const entries = [
      entry("2026-03-01", { stools: 10 }),
      entry("2026-03-20", { stools: 2 }),
    ];
    const s = summarise(entries, 15);
    expect(s.avgStools).toBe(2);
    expect(s.trend).toBe("none");
  });

  it("returns trend 'none' for fewer than 2 entries and for empty input", () => {
    expect(summarise([]).trend).toBe("none");
    expect(summarise([entry("2026-03-01")]).trend).toBe("none");
    expect(summarise([])).toEqual({ avgStools: 0, worstBlood: 0, avgPain: 0, trend: "none" });
  });
});

describe("selfCheck", () => {
  it("returns null on sparse data (fewer than 2 entries in the last 30 days)", () => {
    expect(selfCheck([]).score).toBeNull();
    expect(selfCheck([entry("2026-03-01", { stools: 9, blood: 2 })]).score).toBeNull();
    // Second entry is outside the 30-day window anchored on the newest entry.
    expect(
      selfCheck([entry("2026-01-01", { stools: 9, blood: 2 }), entry("2026-03-01", { stools: 1, blood: 0 })]).score,
    ).toBeNull();
  });

  it("scores exactly on fixtures (by hand: see comments)", () => {
    // Latest entry: stools 4 → subscore 1 (4–6 band); blood 1 → subscore 1. Score = 2.
    expect(
      selfCheck([
        entry("2026-03-01", { stools: 9, blood: 2 }),
        entry("2026-03-02", { stools: 4, blood: 1 }),
      ]).score,
    ).toBe(2);

    // Latest entry: stools 2 → 0 (≤3); blood 0 → 0. Score = 0.
    expect(
      selfCheck([
        entry("2026-03-01", { stools: 6, blood: 1 }),
        entry("2026-03-02", { stools: 2, blood: 0 }),
      ]).score,
    ).toBe(0);

    // Latest entry: stools 12 → 3 (≥10 band); blood 2 → 2. Score = 5.
    expect(
      selfCheck([
        entry("2026-03-01", { stools: 2, blood: 0 }),
        entry("2026-03-02", { stools: 12, blood: 2 }),
      ]).score,
    ).toBe(5);
  });

  it("labels itself a partial-Mayo-style self-check, not a diagnosis", () => {
    const { label } = selfCheck([
      entry("2026-03-01", { stools: 4, blood: 0 }),
      entry("2026-03-02", { stools: 4, blood: 0 }),
    ]);
    expect(label.toLowerCase()).toContain("partial mayo");
    expect(label.toLowerCase()).toContain("not a diagnosis");
  });

  it("still returns a label when the score is null", () => {
    expect(typeof selfCheck([]).label).toBe("string");
  });
});

describe("redFlags", () => {
  it("surfaces NHS urgent wording for ≥6 stools with 'lots' of blood on the same day", () => {
    const flags = redFlags([
      entry("2026-03-01", { stools: 6, blood: 2 }),
      entry("2026-03-02", { stools: 2, blood: 0 }),
    ]);
    expect(flags).toEqual(["very bad or bloody diarrhoea", "symptoms that worry you"]);
  });

  it("adds the emergency wording for severe pain with 'lots' of blood", () => {
    const flags = redFlags([entry("2026-03-01", { stools: 6, blood: 2, pain: 3 })]);
    expect(flags).toEqual(["very bad or bloody diarrhoea", "symptoms that worry you", "severe tummy pain"]);
  });

  it("fires the pain-only pattern without the stools pattern", () => {
    expect(redFlags([entry("2026-03-01", { stools: 2, blood: 2, pain: 3 })])).toEqual(["severe tummy pain"]);
  });

  it("dedupes strings across matching days", () => {
    const flags = redFlags([
      entry("2026-03-01", { stools: 7, blood: 2 }),
      entry("2026-03-02", { stools: 8, blood: 2 }),
    ]);
    expect(flags).toEqual(["very bad or bloody diarrhoea", "symptoms that worry you"]);
  });

  it("does not fire on near-misses: stools without blood, blood without stools, pain without blood", () => {
    expect(redFlags([entry("2026-03-01", { stools: 6, blood: 0 })])).toEqual([]);
    expect(redFlags([entry("2026-03-01", { stools: 6, blood: 1 })])).toEqual([]);
    expect(redFlags([entry("2026-03-01", { stools: 5, blood: 2 })])).toEqual([]);
    expect(redFlags([entry("2026-03-01", { stools: 2, blood: 0, pain: 3 })])).toEqual([]);
  });

  it("returns [] on healthy data and empty input", () => {
    expect(redFlags([])).toEqual([]);
    expect(
      redFlags([entry("2026-03-01"), entry("2026-03-02", { stools: 4, pain: 1, blood: 1 })]),
    ).toEqual([]);
  });
});
