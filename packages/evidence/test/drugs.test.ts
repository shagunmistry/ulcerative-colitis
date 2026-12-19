import { describe, expect, it } from "vitest";
import { DRUGS, TOPIC_DRUGS, drugHref, getSource, SOURCES, topicsIn, type Drug } from "../src";

const known = new Set(SOURCES.map((s) => s.id));
const medicineIds = new Set(topicsIn("medicine").map((t) => t.id));

/** Every fact-bearing field of a drug, so each one can be checked for valid sources. */
function facts(d: Drug) {
  return [d.onset, ...d.monitoring, ...(d.tapering ? [d.tapering] : []), ...(d.vaccines ? [d.vaccines] : [])];
}

describe("drugs", () => {
  it("lists some drug pages", () => {
    expect(DRUGS.length).toBeGreaterThanOrEqual(6);
  });

  it("has unique, non-empty ids and titles", () => {
    expect(new Set(DRUGS.map((d) => d.id)).size).toBe(DRUGS.length);
    for (const d of DRUGS) {
      expect(d.id.length, d.id).toBeGreaterThan(0);
      expect(d.title.length, d.id).toBeGreaterThan(0);
    }
  });

  it("gives every drug an onset and at least one monitoring fact", () => {
    for (const d of DRUGS) {
      expect(d.onset.fact.length, d.id).toBeGreaterThan(0);
      expect(d.monitoring.length, d.id).toBeGreaterThan(0);
      for (const m of d.monitoring) expect(m.fact.length, d.id).toBeGreaterThan(0);
    }
  });

  it("cites only known sources", () => {
    for (const d of DRUGS) {
      for (const f of facts(d)) {
        expect(known.has(f.sourceId), `${d.id}: ${f.sourceId}`).toBe(true);
        expect(() => getSource(f.sourceId)).not.toThrow();
      }
    }
  });

  it("reserves tapering for corticosteroid entries, and steroids do have one", () => {
    for (const d of DRUGS) {
      if (d.tapering) expect(d.class, d.id).toBe("corticosteroid");
    }
    const steroid = DRUGS.find((d) => d.class === "corticosteroid")!;
    expect(steroid.tapering).toBeDefined();
  });

  it("gives every drug id a home: it is a medicine topic id or a topic references it", () => {
    const referenced = new Set(Object.values(TOPIC_DRUGS).flat());
    for (const d of DRUGS) {
      expect(medicineIds.has(d.id) || referenced.has(d.id), d.id).toBe(true);
    }
  });

  it("maps only medicine topics to drug pages", () => {
    for (const topicId of Object.keys(TOPIC_DRUGS)) {
      expect(medicineIds.has(topicId), topicId).toBe(true);
    }
  });

  it("addresses each drug at its own page under treatments", () => {
    for (const d of DRUGS) {
      expect(drugHref(d)).toBe(`/treatments/${d.id}`);
    }
  });

  it("spans all six drug classes", () => {
    const classes = new Set(DRUGS.map((d) => d.class));
    for (const c of [
      "aminosalicylate",
      "corticosteroid",
      "biologic-anticytokine",
      "antitrafficking",
      "jak",
      "sip",
    ] as const) {
      expect(classes.has(c), c).toBe(true);
    }
  });

  it("asks for tuberculosis screening and vaccine checks before biologics", () => {
    const biologic = DRUGS.find((d) => d.class === "biologic-anticytokine")!;
    expect(biologic.vaccines).toBeDefined();
    expect(biologic.monitoring.some((m) => /tuberculosis|TB/i.test(m.fact))).toBe(true);
  });
});
