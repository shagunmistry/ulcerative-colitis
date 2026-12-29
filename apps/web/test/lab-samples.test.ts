import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { score, validateModel } from "../lib/lab/compute";
import { imageToVector, luma } from "../lib/lab/features";
import { decodePng } from "../lib/lab/png";
import model from "../lib/lab/model.json";
import samples from "../lib/lab/samples.json";
import expected from "./fixtures/lab-features.json";

const labModel = validateModel(model)!;
const publicDir = join(__dirname, "../public");
const read = (url: string) => readFileSync(join(publicDir, url));

interface Fixture {
  pixelsSha256: string;
  vector: number[];
  probability: number;
  percent: number;
}

/** The Python-computed features, keyed by sample id. */
const fixtures = expected.samples as unknown as Record<string, Fixture>;
const fixtureFor = (id: string) => {
  const fixture = fixtures[id];
  expect(fixture, `no fixture for ${id}`).toBeDefined();
  return fixture!;
};

describe("the committed samples", () => {
  it("are a handful of images from both sides of the task", () => {
    expect(samples.length).toBeGreaterThanOrEqual(4);
    expect(samples.some((sample) => sample.side === "pathological")).toBe(true);
    expect(samples.some((sample) => sample.side === "normal")).toBe(true);
  });

  it.each(samples)("has both files for %s, and they stay small", (sample) => {
    for (const url of [sample.image, sample.pixels]) {
      expect(statSync(join(publicDir, url)).size, url).toBeGreaterThan(0);
      expect(statSync(join(publicDir, url)).size, url).toBeLessThan(30_000);
    }
  });

  it.each(samples)("keeps %s's pixels byte-identical to the recorded hash", (sample) => {
    const bytes = read(sample.pixels);
    const digest = createHash("sha256").update(bytes).digest("hex");
    expect(digest).toBe(sample.pixelsSha256);
    expect(digest).toBe(fixtureFor(sample.id).pixelsSha256);
  });

  it("credits HyperKvasir and its licence next to the files", () => {
    const text = readFileSync(join(publicDir, "lab/samples/ATTRIBUTION.md"), "utf8");
    expect(text).toContain("CC BY 4.0");
    expect(text).toContain("https://doi.org/10.1038/s41597-020-00622-y");
    for (const sample of samples) expect(text).toContain(sample.member);
  });
});

describe("the browser's feature extraction", () => {
  it("uses Pillow's luma weights, so colour becomes the same grey", () => {
    expect(luma(255, 0, 0)).toBe(76);
    expect(luma(0, 255, 0)).toBe(150);
    expect(luma(0, 0, 255)).toBe(29);
    expect(luma(123, 45, 200)).toBe(86);
  });

  it("refuses bytes that are not a PNG", () => {
    expect(() => decodePng(new Uint8Array([1, 2, 3, 4]))).toThrow(/not a PNG/);
  });

  it.each(samples)("reads %s at the size the model was trained on", (sample) => {
    const image = decodePng(read(sample.pixels));
    expect(image.width).toBe(sample.size);
    expect(image.height).toBe(sample.size);
    expect(image.gray).toHaveLength(sample.size * sample.size);
    for (const value of image.gray) expect(value).toBeGreaterThanOrEqual(0);
    for (const value of image.gray) expect(value).toBeLessThanOrEqual(255);
  });

  it.each(samples)("produces Python's exact feature vector for %s", (sample) => {
    const image = decodePng(read(sample.pixels));
    const vector = imageToVector(image.gray, sample.size);
    const fixture = fixtureFor(sample.id);
    expect(vector).toHaveLength(fixture.vector.length);
    // Six decimals is the precision the export recorded; the arithmetic is identical.
    vector.forEach((value, i) => expect(Math.abs(value - fixture.vector[i]!)).toBeLessThan(1e-6));
  });

  it.each(samples)("reproduces Python's probability for %s", (sample) => {
    const image = decodePng(read(sample.pixels));
    const result = score(labModel, imageToVector(image.gray, sample.size))!;
    const fixture = fixtureFor(sample.id);
    // The fixture records six decimals; allow one unit in that last place for a tie.
    expect(Math.abs(result.probability - fixture.probability)).toBeLessThanOrEqual(1e-6 + 1e-12);
    expect(Math.abs(result.percent - fixture.percent)).toBeLessThanOrEqual(0.1);
    expect(result.citation).toBe(labModel.datasetCitation);
  });

  it("gets exactly two of the six samples wrong, as the page says", () => {
    const wrong = samples.filter((sample) => {
      const image = decodePng(read(sample.pixels));
      const result = score(labModel, imageToVector(image.gray, sample.size))!;
      const calledPathological = result.probability >= 0.5;
      return calledPathological !== (sample.side === "pathological");
    });
    expect(wrong.map((sample) => sample.id).sort()).toEqual(["retroflex-2", "uc-grade-1"]);
  });
});
