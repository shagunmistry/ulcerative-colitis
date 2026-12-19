import { describe, expect, it } from "vitest";
import { validateEntry, type EntryFormValues } from "../lib/tracker/validate";

/**
 * validateEntry is the pure bridge between the form's raw string inputs and
 * the Entry record the store accepts. The DOM layer is tested by hand; this
 * file pins the validation/clamping contract.
 */

const form = (overrides: Partial<EntryFormValues> = {}): EntryFormValues => ({
  date: "2026-12-19",
  stools: "4",
  bristol: "5",
  blood: "0",
  pain: "1",
  urgency: "1",
  energy: "2",
  medsTaken: true,
  note: "ok day",
  ...overrides,
});

describe("validateEntry", () => {
  it("accepts a well-formed form and returns the matching Entry", () => {
    expect(validateEntry(form())).toEqual({
      date: "2026-12-19",
      stools: 4,
      bristol: 5,
      blood: 0,
      pain: 1,
      urgency: 1,
      energy: 2,
      medsTaken: true,
      note: "ok day",
    });
  });

  it("returns null for a malformed or impossible date", () => {
    expect(validateEntry(form({ date: "19-12-2026" }))).toBeNull();
    expect(validateEntry(form({ date: "2026-02-30" }))).toBeNull();
    expect(validateEntry(form({ date: "" }))).toBeNull();
  });

  it("enforces the numeric ranges: stools 0..20, bristol 1..7, scales 0..3", () => {
    expect(validateEntry(form({ stools: "21" }))).toBeNull();
    expect(validateEntry(form({ stools: "-1" }))).toBeNull();
    expect(validateEntry(form({ stools: "2.5" }))).toBeNull();
    expect(validateEntry(form({ stools: "" }))).toBeNull();
    expect(validateEntry(form({ bristol: "0" }))).toBeNull();
    expect(validateEntry(form({ bristol: "8" }))).toBeNull();
    expect(validateEntry(form({ pain: "4" }))).toBeNull();
    expect(validateEntry(form({ urgency: "-1" }))).toBeNull();
    expect(validateEntry(form({ energy: "x" }))).toBeNull();
  });

  it("only accepts blood as exactly none/trace/lots (0|1|2)", () => {
    expect(validateEntry(form({ blood: "2" }))?.blood).toBe(2);
    expect(validateEntry(form({ blood: "3" }))).toBeNull();
    expect(validateEntry(form({ blood: "trace" }))).toBeNull();
  });

  it("hard-clamps the note to 500 chars even if maxLength was bypassed", () => {
    const long = "x".repeat(600);
    const entry = validateEntry(form({ note: long }));
    expect(entry?.note).toHaveLength(500);
    expect(entry?.note).toBe("x".repeat(500));
  });

  it("round-trips edge values: 0 stools, bristol 1, everything 0, empty note", () => {
    expect(validateEntry(form({ stools: "0", bristol: "1", pain: "0", urgency: "0", energy: "0", note: "", medsTaken: false }))).toEqual({
      date: "2026-12-19",
      stools: 0,
      bristol: 1,
      blood: 0,
      pain: 0,
      urgency: 0,
      energy: 0,
      medsTaken: false,
      note: "",
    });
  });
});
