import { describe, expect, it } from "vitest";
import { MEDICINE_PROFILES, SOURCES, doseCost, getSource, resultsFor } from "../src";

const [vedolizumab, infliximab] = MEDICINE_PROFILES;

describe("medicine profiles", () => {
  it("covers vedolizumab and infliximab", () => {
    expect(MEDICINE_PROFILES.map((m) => m.id)).toEqual(["vedolizumab", "infliximab"]);
  });

  it("cites only sources that exist", () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    for (const m of MEDICINE_PROFILES) {
      const cited = [
        ...m.results.map((r) => r.sourceId),
        m.sideEffects.sourceId,
        m.cost.sourceId,
        m.assistance.sourceId,
      ];
      expect(cited.filter((id) => !ids.has(id)), m.id).toEqual([]);
    }
  });

  it("reads each result's percentages from the quoted source text", () => {
    for (const r of MEDICINE_PROFILES.flatMap((m) => m.results)) {
      expect([r.drugPercent, r.placeboPercent]).toEqual(r.quoted.map((q) => parseFloat(q)));
      expect(getSource(r.sourceId).pmid, r.sourceId).toBeTruthy();
    }
  });

  it.each([
    ["all", [["47.1%", "25.5%"], ["41.8%", "15.9%"]]],
    ["naive", [["53.1%", "26.3%"], ["46.9%", "19.0%"]]],
    ["failed", [["39.0%", "20.6%"], ["36.1%", "5.3%"]]],
  ] as const)("gives vedolizumab results for the %s treatment history", (history, quoted) => {
    const found = resultsFor(vedolizumab!, history);
    expect(found.results.map((r) => r.quoted)).toEqual(quoted);
    expect(found.gap).toBeNull();
  });

  it.each(["naive", "failed"] as const)(
    "says infliximab has no result for the %s history and shows the whole-trial result",
    (history) => {
      const found = resultsFor(infliximab!, history);
      expect(found.gap).toMatch(/not reported/i);
      expect(found.results).toEqual(resultsFor(infliximab!, "all").results);
      expect(found.results.length).toBeGreaterThan(0);
    },
  );

  it("says who was counted in every longer-term result", () => {
    for (const r of MEDICINE_PROFILES.flatMap((m) => m.results).filter((r) => r.week > 50)) {
      expect(r.counted, `${r.sourceId} week ${r.week}`).toMatch(/responded|everyone/i);
    }
  });

  it("says that vedolizumab's later placebo group had first taken the medicine", () => {
    for (const r of vedolizumab!.results.filter((r) => r.week > 50)) expect(r.counted).toMatch(/switched to placebo/i);
  });

  it("works out a dose cost from the Medicare payment limit", () => {
    expect(doseCost(vedolizumab!.cost.prices[0]!, 300)).toBeCloseTo(6284.7, 2);
    expect(doseCost(infliximab!.cost.prices[0]!, 350)).toBeCloseTo(1044.96, 2);
  });

  it("records a boxed warning for infliximab and none for vedolizumab", () => {
    expect(vedolizumab!.sideEffects.boxed).toBeNull();
    expect(infliximab!.sideEffects.boxed).toMatch(/serious infections/i);
  });
});
