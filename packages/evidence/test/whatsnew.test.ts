import { describe, expect, it } from "vitest";
import { DIGEST, digestHref, latestDigest } from "../src/whatsnew";
import { SOURCES } from "../src/sources";

const known = new Set(SOURCES.map((s) => s.id));

describe("whats-new digest", () => {
  it("has unique ids and ISO YYYY-MM months", () => {
    expect(DIGEST.length).toBeGreaterThan(0);
    expect(new Set(DIGEST.map((d) => d.id)).size).toBe(DIGEST.length);
    expect(new Set(DIGEST.map((d) => d.month)).size).toBe(DIGEST.length);
    for (const d of DIGEST) expect(d.month, d.id).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
  });

  it("keeps at most 10 items per month", () => {
    for (const d of DIGEST) expect(d.items.length, d.id).toBeLessThanOrEqual(10);
  });

  it("gives every item a title, a takeaway and a real source", () => {
    for (const d of DIGEST) {
      for (const item of d.items) {
        expect(item.title.length, `${d.id}: ${item.sourceId}`).toBeGreaterThan(0);
        expect(item.takeaway.length, `${d.id}: ${item.sourceId}`).toBeGreaterThan(0);
        expect(known.has(item.sourceId), `${d.id}: unknown source ${item.sourceId}`).toBe(true);
      }
    }
  });

  it("keeps takeaways in short sentences", () => {
    for (const d of DIGEST) {
      for (const item of d.items) {
        const sentences = item.takeaway.split(/(?<=[.?!])\s+/);
        const words = item.takeaway.split(/\s+/).length;
        expect(words / sentences.length, `${d.id}: ${item.sourceId}`).toBeLessThanOrEqual(22);
      }
    }
  });

  it("does not repeat a PMID within a month", () => {
    for (const d of DIGEST) {
      const pmids = d.items.flatMap((item) => (item.pmid ? [item.pmid] : []));
      expect(new Set(pmids).size, d.id).toBe(pmids.length);
    }
  });

  it("marks each item's pmid field with the same PMID as its source", () => {
    for (const d of DIGEST) {
      for (const item of d.items) {
        if (!item.pmid) continue;
        const source = SOURCES.find((s) => s.id === item.sourceId)!;
        expect(item.pmid, item.sourceId).toBe(source.pmid);
      }
    }
  });

  it("returns the newest month from latestDigest", () => {
    const latest = latestDigest();
    const newest = [...DIGEST].map((d) => d.month).sort().at(-1)!;
    expect(latest.month).toBe(newest);
  });

  it("addresses each digest by page and month anchor", () => {
    const d = DIGEST[0];
    expect(digestHref(d)).toBe(`/research/whats-new#${d.month}`);
  });
});
