import { describe, expect, it } from "vitest";
import { ACTIVE_STATUSES, Trial, activeTrials, activeTrialsIn, byPhase, byPhaseIn, snapshot, snapshotDate } from "../src/trials";

const NCT = /^NCT\d{8}$/;

describe("trials snapshot", () => {
  it("loads the committed snapshot", () => {
    expect(snapshot.trials.length).toBeGreaterThan(0);
    expect(snapshotDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(snapshotDate()).toBe(snapshot.fetchedOn);
  });

  it("has only unique, well-formed nctIds", () => {
    const ids = snapshot.trials.map((t) => t.nctId);
    expect(ids.every((id) => NCT.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("activeTrials filters to ACTIVE_STATUSES only", () => {
    const active = activeTrials();
    expect(active.length).toBeGreaterThan(0);
    expect(active.every((t) => ACTIVE_STATUSES.includes(t.status))).toBe(true);
    // and filtering is real: the snapshot could in principle hold anything, so verify via injection
    const mixed = activeTrialsIn({
      fetchedOn: "2024-01-01",
      trials: [
        { nctId: "NCT00000001", title: "A", phase: "2", status: "RECRUITING", sponsor: "S" },
        { nctId: "NCT00000002", title: "B", phase: "3", status: "TERMINATED", sponsor: "S" },
      ],
    });
    expect(mixed.map((t) => t.nctId)).toEqual(["NCT00000001"]);
  });

  it("byPhase buckets are exhaustive and disjoint", () => {
    const buckets = byPhase();
    const keys = ["1", "2", "3", "4", "combined", "n/a"];
    expect(Object.keys(buckets).sort()).toEqual([...keys].sort());
    const all = keys.flatMap((k) => buckets[k as Trial["phase"]]);
    expect(all.length).toBe(activeTrials().length);
    // disjoint: no nctId appears twice
    expect(new Set(all.map((t) => t.nctId)).size).toBe(all.length);
    // exhaustive: every active trial lands in exactly one bucket consistent with its phase
    for (const t of activeTrials()) {
      expect(buckets[t.phase].some((b) => b.nctId === t.nctId)).toBe(true);
    }
  });

  it("handles an empty snapshot", () => {
    const empty = { fetchedOn: "2024-01-01", trials: [] };
    expect(activeTrialsIn(empty)).toEqual([]);
    const buckets = byPhaseIn([]);
    expect(Object.keys(buckets).sort()).toEqual(["1", "2", "3", "4", "combined", "n/a"]);
    expect(Object.values(buckets).every((v) => v.length === 0)).toBe(true);
  });
});
