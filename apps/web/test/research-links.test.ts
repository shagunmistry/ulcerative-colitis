import { describe, expect, it } from "vitest";
import { MECHANISMS } from "@uc/evidence";
import { PIPELINE_LINKS } from "../lib/research/links";

// The full set of therapy ids the simulator can model (mirrors TherapyId in
// @uc/sim; checked as values here because TherapyId is only a type).
const THERAPY_IDS = ["aminosalicylate", "corticosteroid", "cytokine", "trafficking", "microbial"];

describe("PIPELINE_LINKS", () => {
  it("maps only pipeline (not yet approved) mechanisms", () => {
    const pipelineIds = new Set(MECHANISMS.filter((m) => m.pipeline).map((m) => m.id));
    expect(pipelineIds.size).toBeGreaterThan(0);
    for (const link of PIPELINE_LINKS) {
      expect(pipelineIds.has(link.mechanism)).toBe(true);
    }
  });

  it("maps every mechanism to a therapy the simulator actually has", () => {
    for (const link of PIPELINE_LINKS) {
      expect(THERAPY_IDS).toContain(link.therapy);
    }
  });

  it("gives every entry a non-empty label and note", () => {
    expect(PIPELINE_LINKS.length).toBeGreaterThan(0);
    for (const link of PIPELINE_LINKS) {
      expect(link.label.trim().length).toBeGreaterThan(0);
      expect(link.note.trim().length).toBeGreaterThan(0);
    }
  });

  it("flags every note as an illustrative stand-in", () => {
    for (const link of PIPELINE_LINKS) {
      expect(link.note.toLowerCase()).toContain("illustrative");
    }
  });

  it("uses each pipeline mechanism at most once", () => {
    const ids = PIPELINE_LINKS.map((l) => l.mechanism);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
