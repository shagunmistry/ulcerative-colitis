import { describe, expect, it } from "vitest";
import { phaseCounts, pluralize } from "../lib/research";
import type { ClinicalTrial } from "@uc/evidence";

const trial = (phase: ClinicalTrial["phase"]): ClinicalTrial => ({
  nctId: "NCT00000000",
  title: "t",
  phase,
  status: "RECRUITING",
  sponsor: "s",
});

describe("phaseCounts", () => {
  it("returns every phase bucket in fixed order, zero included", () => {
    const counts = phaseCounts([]);
    expect(counts.map((c) => c.phase)).toEqual(["1", "2", "3", "4", "combined", "n/a"]);
    expect(counts.every((c) => c.count === 0)).toBe(true);
  });

  it("counts trials per phase", () => {
    const counts = phaseCounts([trial("2"), trial("2"), trial("3"), trial("n/a")]);
    expect(counts).toEqual([
      { phase: "1", count: 0 },
      { phase: "2", count: 2 },
      { phase: "3", count: 1 },
      { phase: "4", count: 0 },
      { phase: "combined", count: 0 },
      { phase: "n/a", count: 1 },
    ]);
  });
});

describe("pluralize", () => {
  it("uses the singular for one and plural otherwise", () => {
    expect(pluralize(1, "trial")).toBe("1 trial");
    expect(pluralize(0, "trial")).toBe("0 trials");
    expect(pluralize(5, "trial")).toBe("5 trials");
  });

  it("honours an irregular plural", () => {
    expect(pluralize(2, "study", "studies")).toBe("2 studies");
  });
});
