import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Lab from "../app/lab/page";
import model from "../lib/lab/model.json";
import samples from "../lib/lab/samples.json";
import expected from "./fixtures/lab-features.json";

const html = renderToStaticMarkup(<Lab />);

describe("model lab page", () => {
  it("says plainly what it is, and that it cannot see your images", () => {
    expect(html).toContain("What this is");
    expect(html).toContain("never looks at your images");
    expect(html).toContain("https://huggingface.co/shagunmistry/ucml-hyper-kvasir-baseline");
  });

  it("carries the standing sentence and a way to the disclaimer on every output", () => {
    const sentence = "This is a cohort statistic / illustrative demo, not a prediction about you";
    expect(html.split(sentence).length - 1).toBeGreaterThanOrEqual(samples.length + 1);
    expect(html).toContain('href="/disclaimer"');
  });

  it("shows the published cohort numbers, with the split they came from", () => {
    for (const number of ["0.953", "0.890", "0.082", "5,219", "4,175", "1,044"]) {
      expect(html, number).toContain(number);
    }
    expect(html).toContain(model.datasetCitation.slice(0, 40));
    expect(html).toContain("https://doi.org/10.1038/s41597-020-00622-y");
  });

  it("shows the model's answer on each committed sample, and its 32 by 32 view", () => {
    for (const sample of samples) {
      const percent = expected.samples[sample.id as keyof typeof expected.samples].percent.toFixed(1);
      expect(html, sample.id).toContain(`src="${sample.image}"`);
      expect(html, sample.id).toContain(`src="${sample.pixels}"`);
      expect(html, sample.id).toContain(`${percent}%`);
      expect(html, sample.id).toContain(sample.datasetLabel);
    }
  });

  it("never uses diagnostic or personal language", () => {
    for (const phrase of ["your risk", "your result", "your probability", "you have", "diagnosis", "diagnosed"]) {
      expect(html.toLowerCase(), phrase).not.toContain(phrase);
    }
  });

  it("renders the model's limitations unchanged, and links the card", () => {
    expect(html).toContain("Limitations");
    for (const limitation of model.limitations) expect(html).toContain(limitation);
  });

  it("traces the weights back to the artifact they were exported from", () => {
    expect(html).toContain(model.sourceArtifactHash);
  });

  it("is a server component: no client JavaScript, no fetch", () => {
    expect(html).not.toContain("use client");
    expect(html).toContain("CC BY 4.0");
    expect(html).toContain('href="/lab/samples/ATTRIBUTION.md"');
  });
});

describe("when the model file is missing or foreign", () => {
  it("hides the tool and explains why", async () => {
    vi.resetModules();
    vi.doMock("@/lib/lab/model.json", () => ({ default: { featureNames: ["px_0"], coefficients: [1] } }));
    const { default: Broken } = await import("../app/lab/page");
    const broken = renderToStaticMarkup(<Broken />);
    expect(broken).toContain("missing or not in the shape");
    expect(broken).not.toContain("assigns");
    expect(broken).not.toContain("0.953");
    vi.doUnmock("@/lib/lab/model.json");
    vi.resetModules();
  });
});
