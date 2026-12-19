import { describe, expect, it } from "vitest";
import { EATING, SOURCES, eatingHref, search } from "../src";

describe("eating guide", () => {
  it("has unique ids", () => {
    expect(new Set(EATING.map((e) => e.id)).size).toBe(EATING.length);
  });

  it("gives every section a plain summary, a caveat, the science and known sources", () => {
    const known = new Set(SOURCES.map((s) => s.id));
    for (const e of EATING) {
      expect(e.plain.length, e.id).toBeGreaterThan(0);
      expect(e.caveat.length, e.id).toBeGreaterThan(0);
      expect(e.science.length, e.id).toBeGreaterThan(0);
      expect(e.sourceIds.length, e.id).toBeGreaterThan(0);
      expect(e.sourceIds.filter((s) => !known.has(s)), e.id).toEqual([]);
    }
  });

  it("keeps plain summaries in short sentences", () => {
    for (const e of EATING) {
      const sentences = e.plain.split(/(?<=[.?!])\s+/);
      const words = e.plain.split(/\s+/).length;
      expect(words / sentences.length, e.id).toBeLessThanOrEqual(22);
    }
  });

  it("covers flares, remission, tested approaches and checked myths", () => {
    const ids = EATING.map((e) => e.id);
    expect(ids).toEqual(expect.arrayContaining(["during-a-flare", "in-remission", "evidence-supported", "myths-checked"]));
  });

  it("addresses each section by page and anchor", () => {
    for (const e of EATING) expect(eatingHref(e.id)).toBe(`/eating#${e.id}`);
    expect(eatingHref("myths-checked")).toBe("/eating#myths-checked");
  });

  it("never claims a diet cures the disease", () => {
    for (const e of EATING) {
      for (const text of [e.plain, e.caveat, ...e.science]) {
        const sentences = text.split(/(?<=[.?!])\s+/);
        for (const sentence of sentences) {
          if (!/\bcures?\b/i.test(sentence)) continue;
          expect(
            /\b(not|no|never|cannot|beware|wary|does not|do not)\b/i.test(sentence),
            `${e.id}: ${sentence}`,
          ).toBe(true);
        }
      }
    }
  });

  it("cross-links the evidence section to the diet topics", () => {
    const section = EATING.find((e) => e.id === "evidence-supported")!;
    const hrefs = (section.related ?? []).map((r) => r.href);
    expect(hrefs).toEqual(expect.arrayContaining(["/treatments/other#curcumin", "/treatments/other#probiotics", "/treatments/other#fmt", "/treatments/other#diet"]));
  });

  it("is findable through search", () => {
    const hrefs = (q: string) => search(q).map((h) => h.href);
    expect(hrefs("what to eat during a flare")).toContain("/eating#during-a-flare");
    expect(hrefs("elimination diet")).toContain("/eating#myths-checked");
  });
});
