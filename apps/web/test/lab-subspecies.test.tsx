import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SubspeciesLab from "../app/lab/subspecies/page";
import Lab from "../app/lab/page";
import { LabNav } from "../components/lab/LabNav";
import { SubspeciesBars } from "../components/lab/SubspeciesBars";
import data from "../lib/lab/subspecies.json";
import { rowLabel, validateSubspecies } from "../lib/lab/subspecies";

const html = renderToStaticMarkup(<SubspeciesLab />);
const parsed = validateSubspecies(data)!;

describe("subspecies abundance data", () => {
  it("accepts the committed table and keeps its order and totals", () => {
    expect(parsed).not.toBeNull();
    expect(parsed.rows).toHaveLength(60);
    expect(parsed.sample.subspecies).toBe(256);
    expect(parsed.rows[0]!.cluster).toBe("0001001001");
    expect(parsed.rows.every((row) => row.intersectBp >= 15000)).toBe(true);
    for (let i = 1; i < parsed.rows.length; i += 1) {
      expect(parsed.rows[i]!.fraction).toBeLessThanOrEqual(parsed.rows[i - 1]!.fraction);
    }
    const stored = parsed.rows.reduce((sum, row) => sum + row.fraction, 0);
    expect(stored).toBeLessThan(parsed.sample.assignedFraction);
  });

  it("names an unnamed cluster by its UHGG id", () => {
    expect(rowLabel({ cluster: "0001001001", species: null, fraction: 0.1, intersectBp: 20000, ani: 0.9 })).toBe(
      "Unclassified UHGG cluster 0001001001",
    );
    expect(rowLabel({ cluster: "0029001001", species: "Gemmiger qucibialis", fraction: 0.1, intersectBp: 20000, ani: 0.9 })).toBe(
      "Gemmiger qucibialis",
    );
  });

  it("rejects a broken copy rather than chart it", () => {
    const broken = structuredClone(data) as unknown as typeof data;
    expect(validateSubspecies({ ...broken, rows: [] })).toBeNull();
    expect(validateSubspecies({ ...broken, source: { ...broken.source, tableSha256: "not-a-hash" } })).toBeNull();

    const outOfOrder = structuredClone(data) as unknown as typeof data;
    outOfOrder.rows.reverse();
    expect(validateSubspecies(outOfOrder)).toBeNull();

    const duplicate = structuredClone(data) as unknown as typeof data;
    duplicate.rows[1]!.cluster = duplicate.rows[0]!.cluster;
    expect(validateSubspecies(duplicate)).toBeNull();

    const tooLittleOverlap = structuredClone(data) as unknown as typeof data;
    tooLittleOverlap.rows[0]!.intersectBp = 14999;
    expect(validateSubspecies(tooLittleOverlap)).toBeNull();

    const tooMuch = structuredClone(data) as unknown as typeof data;
    tooMuch.rows[0]!.fraction = 1;
    expect(validateSubspecies(tooMuch)).toBeNull();
  });
});

describe("strain-level lab page", () => {
  it("puts the measured numbers and the sample size on the page", () => {
    for (const value of ["256", "45.8%", "8,976,262", "17,952,524", "865 MB", "129", "63.4%", "50.4%"]) {
      expect(html, value).toContain(value);
    }
  });

  it("states the public provenance and the dataset citation", () => {
    for (const value of [
      "SRR5935887",
      "SAMN07509588",
      "C3003C9",
      "3003",
      "female",
      "age",
      "29",
      "ulcerative colitis",
      "2014-08-28",
      "USA",
      "iHMP",
      "10.1038/s41586-019-1237-9",
      "Multi-omics of the gut microbial ecosystem in inflammatory bowel diseases",
      "sourmash",
      "4.10.0",
      "HuMSub_51_1000.sbt.zip",
      "15000",
    ]) {
      expect(html, value).toContain(value);
    }
  });

  it("charts the top subspecies, keeping unnamed clusters visible", () => {
    expect(html.split('role="tooltip"').length - 1).toBe(32);
    expect(html).toContain("Unclassified UHGG cluster 0001001001");
    expect(html).toContain("Bacteroides sp007097645");
    expect(html).toContain("Gemmiger qucibialis");
    expect(html).toContain("2,458,000 bp");
    expect(html.split("Containment ANI:").length - 1).toBe(32);
    expect(html).toContain("No species name (UHGG cluster)");
  });

  it("carries every limit in the honesty card", () => {
    for (const phrase of [
      "One sample, one person",
      "no healthy comparison",
      "Abundance is not cause",
      "colorectal cancer, not UC",
      "does not replicate, extend or contradict",
      "Most of what was measured has no species name",
      "Label coverage is partial",
      "research-grade, not a clinical test",
      "A percentage is not a cell count",
      "not a clinical test",
    ]) {
      expect(html, phrase).toContain(phrase);
    }
  });

  it("links back to the topic, the data entry, the disclaimer and the table", () => {
    for (const href of [
      "/understand#subspecies",
      "/data#humsub",
      "/disclaimer",
      "/lab/subspecies/ATTRIBUTION.md",
      "/lab/subspecies/uc3011_annotated.csv",
    ]) {
      expect(html, href).toContain(`href="${href}"`);
    }
  });

  it("does not use personal or diagnostic language", () => {
    for (const phrase of ["your risk", "your result", "your probability", "you have ulcerative colitis"]) {
      expect(html.toLowerCase(), phrase).not.toContain(phrase);
    }
  });
});

describe("lab navigation", () => {
  it("names both demos and marks the current one", () => {
    const nav = renderToStaticMarkup(<LabNav current="subspecies" />);
    expect(nav).toContain('aria-label="Lab demos"');
    expect(nav).toContain('href="/lab"');
    expect(nav).toContain('href="/lab/subspecies"');
    const active = nav.match(/<a[^>]*href="\/lab\/subspecies"[^>]*>/)?.[0] ?? "";
    expect(active).toContain('aria-current="page"');
    const other = nav.match(/<a[^>]*href="\/lab"[^>]*>/)?.[0] ?? "";
    expect(other).not.toContain("aria-current");
  });

  it("is on the model lab too", () => {
    const page = renderToStaticMarkup(<Lab />);
    expect(page).toContain('aria-label="Lab demos"');
    const active = page.match(/<a[^>]*href="\/lab"[^>]*>/)?.[0] ?? "";
    expect(active).toContain('aria-current="page"');
  });

  it("renders the figure as a labelled list of buttons", () => {
    const figure = renderToStaticMarkup(
      <SubspeciesBars rows={parsed.rows} total={parsed.sample.subspecies} assignedFraction={parsed.sample.assignedFraction} />,
    );
    expect(figure.split("<button").length - 1).toBe(32);
    expect(figure).toContain("Hover or focus a bar");
    expect(figure).toContain("share of the sample");
  });
});
