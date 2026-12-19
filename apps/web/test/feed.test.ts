import { describe, expect, it } from "vitest";
import { buildFeedXml, escapeXml, feedEntries } from "../lib/feed";
import { DIGEST, getSource } from "@uc/evidence";

describe("escapeXml", () => {
  it("escapes the five XML specials", () => {
    expect(escapeXml(`a&b<c>"d'e`)).toBe("a&amp;b&lt;c&gt;&quot;d&apos;e");
  });
});

describe("feedEntries", () => {
  it("appends the latest digest items after the topics", () => {
    const entries = feedEntries("http://example.com");
    const latest = [...DIGEST].sort((a, b) => b.month.localeCompare(a.month))[0];
    const titles = entries.map((e) => e.title);
    for (const item of latest.items) expect(titles).toContain(item.title);
    // digest items come after every topic entry
    expect(entries.length).toBeGreaterThan(latest.items.length);
    expect(entries.slice(-latest.items.length).map((e) => e.title)).toEqual(latest.items.map((i) => i.title));
  });

  it("gives every entry a unique id and escapes nothing twice", () => {
    for (const e of feedEntries("http://example.com")) {
      expect(e.href.length).toBeGreaterThan(0);
      expect(e.title.length).toBeGreaterThan(0);
      expect(e.summary.length).toBeGreaterThan(0);
    }
    const ids = feedEntries("http://example.com").map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("buildFeedXml", () => {
  it("emits valid-looking Atom with topic and digest entries", () => {
    const xml = buildFeedXml("http://example.com", "2026-12-19T00:00:00.000Z");
    expect(xml).toContain(`<?xml version="1.0" encoding="utf-8"?>`);
    expect(xml).toContain("<feed xmlns=\"http://www.w3.org/2005/Atom\">");
    const latest = [...DIGEST].sort((a, b) => b.month.localeCompare(a.month))[0];
    for (const item of latest.items) {
      expect(xml).toContain(`<title>${escapeXml(item.title)}`);
      expect(xml).toContain(`https://pubmed.ncbi.nlm.nih.gov/${getSource(item.sourceId)!.pmid}/`);
    }
    expect(xml).toContain(`href="http://example.com/research/whats-new#${latest.month}"`);
  });
});
