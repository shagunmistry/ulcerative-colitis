// Editorial mechanism annotations over the committed trials snapshot.
// Annotation = editorial fact: every claim here is guarded by tests.
import { describe, expect, it } from "vitest";
import {
  ANNOTATIONS,
  MECHANISMS,
  Mechanism,
  MechanismMeta,
  byMechanism,
  mechanismHref,
} from "../src/trial-annotations";
import { TOPICS, topicHref } from "../src/topics";
import { activeTrials, ClinicalTrial } from "../src/trials";

const NCT = /^NCT\d{8}$/;

const mechanismById = new Map(MECHANISMS.map((m) => [m.id, m]));

describe("MECHANISMS", () => {
  it("covers every declared mechanism id, exactly once", () => {
    const expected: Mechanism[] = [
      "tl1a", "il23", "il1223", "integrin", "jak", "tyk2",
      "sip", "tnf", "microbiome", "small-molecule-other", "unclassified",
    ];
    expect(MECHANISMS.map((m) => m.id).sort()).toEqual([...expected].sort());
    expect(new Set(MECHANISMS.map((m) => m.id)).size).toBe(MECHANISMS.length);
  });

  it("has non-empty labels", () => {
    for (const m of MECHANISMS) expect(m.label.trim().length).toBeGreaterThan(0);
  });

  it("pipeline mechanisms carry a non-empty caveat; approved ones do not mislabel", () => {
    const pipelineIds: Mechanism[] = ["tl1a", "tyk2", "microbiome", "small-molecule-other"];
    const approvedIds: Mechanism[] = ["il23", "il1223", "integrin", "jak", "sip", "tnf"];
    for (const m of MECHANISMS) {
      if (m.pipeline) expect(m.caveat?.trim().length ?? 0).toBeGreaterThan(0);
    }
    for (const id of pipelineIds) {
      expect(mechanismById.get(id)?.pipeline).toBe(true);
    }
    for (const id of approvedIds) {
      expect(mechanismById.get(id)?.pipeline).toBe(false);
    }
    // unclassified is a bucket, not a therapy class: never pipeline
    expect(mechanismById.get("unclassified")?.pipeline).toBe(false);
  });

  it("every topicAnchor resolves to a real TOPIC entry", () => {
    for (const m of MECHANISMS) {
      if (m.topicAnchor) {
        const topic = TOPICS.find((t) => t.id === m.topicAnchor);
        expect(topic, `topic id "${m.topicAnchor}" (mechanism ${m.id})`).toBeDefined();
        // and the href routes to the topic's own page
        expect(topicHref(topic!)).toContain(`#${m.topicAnchor}`);
      }
    }
  });
});

describe("ANNOTATIONS", () => {
  it("references only real, active trials in the snapshot, without duplicates", () => {
    const activeIds = new Set(activeTrials().map((t) => t.nctId));
    expect(ANNOTATIONS.length).toBeGreaterThanOrEqual(15);
    const seen = new Set<string>();
    for (const a of ANNOTATIONS) {
      expect(NCT.test(a.nctId)).toBe(true);
      expect(activeIds.has(a.nctId), `${a.nctId} not in active snapshot`).toBe(true);
      expect(seen.has(a.nctId), `duplicate annotation for ${a.nctId}`).toBe(false);
      seen.add(a.nctId);
      expect(mechanismById.has(a.mechanism)).toBe(true);
      expect(a.mechanism).not.toBe("unclassified"); // unclassified is implicit, never annotated
    }
  });
});

describe("byMechanism", () => {
  const buckets = byMechanism();
  const bucketOf = (nctId: string) =>
    buckets.find((b) => b.trials.some((t) => t.nctId === nctId))?.cls;

  it("has a bucket for every mechanism, including unclassified", () => {
    expect(buckets.length).toBe(MECHANISMS.length);
    const ids = new Set(buckets.map((b) => b.cls));
    for (const m of MECHANISMS) expect(ids.has(m.id)).toBe(true);
  });

  it("every annotated trial appears exactly once, in its annotated class", () => {
    for (const a of ANNOTATIONS) {
      expect(bucketOf(a.nctId)).toBe(a.mechanism);
    }
  });

  it("buckets are disjoint and exhaustive over activeTrials", () => {
    const all = buckets.flatMap((b) => b.trials);
    expect(all.length).toBe(activeTrials().length);
    expect(new Set(all.map((t) => t.nctId)).size).toBe(all.length);
    const activeIds = new Set(activeTrials().map((t) => t.nctId));
    for (const t of all) expect(activeIds.has(t.nctId)).toBe(true);
  });

  it("unclassified bucket is exactly the unannotated remainder", () => {
    const annotated = new Set(ANNOTATIONS.map((a) => a.nctId));
    const unclassified = buckets.find((b) => b.cls === "unclassified")!.trials;
    expect(new Set(unclassified.map((t) => t.nctId))).toEqual(
      new Set(activeTrials().filter((t) => !annotated.has(t.nctId)).map((t) => t.nctId)),
    );
    expect(unclassified.length).toBe(activeTrials().length - ANNOTATIONS.length);
  });
});

describe("mechanismHref", () => {
  it("builds a stable anchor per mechanism on the research trials page", () => {
    for (const m of MECHANISMS) {
      expect(mechanismHref(m.id)).toBe(`/research/trials#${m.id}`);
    }
  });
});

// Type-level sanity: MechanismMeta is the exported shape.
const _meta: MechanismMeta = { id: "tl1a", label: "TL1A", pipeline: true, caveat: "x" };
const _t: ClinicalTrial[] = byMechanism()[0].trials;
void _meta; void _t;
