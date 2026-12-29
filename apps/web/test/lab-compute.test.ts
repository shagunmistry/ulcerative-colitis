import { describe, expect, it } from "vitest";
import { POSITIVE_LABEL, round, score, sigmoid, validateModel } from "../lib/lab/compute";
import type { LabModel } from "../lib/lab/model";
import expected from "./fixtures/lab-features.json";
import model from "../lib/lab/model.json";

const labModel = validateModel(model)!;

/** One unit in the fixture's last recorded place, plus floating-point noise. */
const ROUNDING_TIE = 1e-6 + 1e-12;

/** A tiny model whose answer can be checked by hand: two features, plain weights. */
const toy = (): LabModel => ({
  featureNames: ["px_0", "rowmean_0", "rowstd_0"],
  coefficients: [1, -2, 0.5],
  intercept: 0.25,
  datasetCitation: "Toy dataset (2026). https://example.org/toy",
  trainedOn: "fixture",
  limitations: ["A toy, for arithmetic tests only."],
  sourceArtifactHash: "0".repeat(64),
  metrics: { rocAuc: 0.5, accuracy: 0.5, brier: 0.25, n: { train: 10, test: 5 } },
});

describe("scoring", () => {
  it("is the logistic curve: a dot product and a sigmoid", () => {
    // 0.25 + 1*0.5 + (-2)*0.25 + 0.5*0 = 0.25 -> sigmoid(0.25) = 0.5621765...
    const result = score(toy(), [0.5, 0.25, 0])!;
    expect(result.probability).toBe(round(sigmoid(0.25), 6));
    expect(result.probability).toBe(0.562177);
    expect(result.percent).toBe(56.2);
  });

  it("returns a structured answer, always about the dataset's abnormal class", () => {
    const result = score(toy(), [0, 0, 0])!;
    expect(Object.keys(result).sort()).toEqual(["citation", "cohortN", "label", "percent", "probability"]);
    expect(result.label).toBe(POSITIVE_LABEL);
    expect(result.cohortN).toBe(15);
    expect(result.citation).toBe("Toy dataset (2026). https://example.org/toy");
  });

  it("rounds to six decimals, so the page cannot show false precision", () => {
    const result = score(toy(), [1 / 3, 0.123456789, 0.987654321])!;
    expect(result.probability).toBe(round(result.probability, 6));
    expect(result.percent).toBe(round(result.percent, 1));
  });

  it("returns null for a vector of the wrong length", () => {
    expect(score(toy(), [0.5, 0.25])).toBeNull();
    expect(score(toy(), [0.5, 0.25, 0, 0])).toBeNull();
  });

  it("returns null rather than a number for a vector that is not finite", () => {
    expect(score(toy(), [Number.NaN, 0, 0])).toBeNull();
    expect(score(toy(), [0, Number.POSITIVE_INFINITY, 0])).toBeNull();
  });

  it("returns null for a model the page would not show", () => {
    expect(validateModel({ coefficients: [1] })).toBeNull();
  });
});

describe("the committed model, on the Python-computed feature vectors", () => {
  const samples = Object.entries(expected.samples);

  it("has a fixture for every committed sample", () => {
    expect(samples.length).toBeGreaterThanOrEqual(4);
  });

  it.each(samples)("reproduces Python's probability for %s", (_, fixture) => {
    const result = score(labModel, fixture.vector)!;
    // Python computed these from the same image with the same weights. The fixture
    // records six decimals, so allow one unit in that last place: a value sitting
    // exactly on a rounding tie may land on either side of it.
    expect(Math.abs(result.probability - fixture.probability)).toBeLessThanOrEqual(ROUNDING_TIE);
    expect(Math.abs(result.percent - fixture.percent)).toBeLessThanOrEqual(0.1);
    expect(result.citation).toBe(labModel.datasetCitation);
    expect(result.citation.length).toBeGreaterThan(0);
    expect(result.cohortN).toBe(5219);
  });

  it("keeps every probability inside [0, 1]", () => {
    for (const [, fixture] of samples) {
      const result = score(labModel, fixture.vector)!;
      expect(result.probability).toBeGreaterThanOrEqual(0);
      expect(result.probability).toBeLessThanOrEqual(1);
    }
  });
});
