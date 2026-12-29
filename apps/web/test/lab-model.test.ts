import { describe, expect, it } from "vitest";
import { cohortN, featureSize, round, validateModel } from "../lib/lab/compute";
import { featureNames } from "../lib/lab/features";
import model from "../lib/lab/model.json";

const labModel = validateModel(model);

describe("generated model file (lib/lab/model.json)", () => {
  it("is a model the page accepts", () => {
    expect(labModel).not.toBeNull();
  });

  it("carries every field the page reads", () => {
    expect(Object.keys(model).sort()).toEqual([
      "coefficients",
      "datasetCitation",
      "featureNames",
      "intercept",
      "limitations",
      "metrics",
      "sourceArtifactHash",
      "trainedOn",
    ]);
  });

  it("holds one weight per named feature, in the trainer's layout", () => {
    expect(labModel!.featureNames).toEqual(featureNames(32));
    expect(labModel!.coefficients).toHaveLength(1088);
    expect(featureSize(labModel!)).toBe(32);
    expect(Number.isFinite(labModel!.intercept)).toBe(true);
  });

  it("rounds every weight to six decimals, so a re-export never shows a spurious diff", () => {
    for (const coefficient of labModel!.coefficients) expect(coefficient).toBe(round(coefficient, 6));
    expect(labModel!.intercept).toBe(round(labModel!.intercept, 6));
  });

  it("traces back to its source artifact by hash", () => {
    expect(labModel!.sourceArtifactHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("names the dataset and its paper, so every number on the page has a source", () => {
    expect(labModel!.datasetCitation).toContain("HyperKvasir");
    expect(labModel!.datasetCitation).toContain("https://doi.org/10.1038/s41597-020-00622-y");
  });

  it("shows the model's own limits, not an empty list", () => {
    expect(labModel!.limitations.length).toBeGreaterThan(0);
    for (const limitation of labModel!.limitations) expect(limitation.trim().length).toBeGreaterThan(0);
  });

  it("carries the published cohort numbers, on the split they were measured on", () => {
    expect(labModel!.metrics).toEqual({
      rocAuc: 0.953483,
      accuracy: 0.889847,
      brier: 0.081756,
      n: { train: 4175, test: 1044 },
    });
    expect(cohortN(labModel!)).toBe(5219);
  });

  it("was trained on real data, not the seeded fixture", () => {
    expect(labModel!.trainedOn).toBe("data");
  });
});

describe("validateModel", () => {
  const foreign: [string, unknown][] = [
    ["missing", undefined],
    ["null", null],
    ["a string", "model"],
    ["an array", []],
    ["an empty object", {}],
    ["no features", { ...model, featureNames: [], coefficients: [] }],
    ["fewer weights than features", { ...model, coefficients: model.coefficients.slice(1) }],
    ["a weight that is not a number", { ...model, coefficients: [...model.coefficients.slice(1), "1"] }],
    ["an infinite intercept", { ...model, intercept: Number.POSITIVE_INFINITY }],
    ["an empty citation", { ...model, datasetCitation: "  " }],
    ["no limitations", { ...model, limitations: [] }],
    ["a hash of the wrong shape", { ...model, sourceArtifactHash: "abc123" }],
    ["an AUC outside [0, 1]", { ...model, metrics: { ...model.metrics, rocAuc: 1.4 } }],
    ["a split of zero images", { ...model, metrics: { ...model.metrics, n: { train: 0, test: 10 } } }],
    ["feature names from another model", { ...model, featureNames: ["a", "b", "c"], coefficients: [1, 2, 3] }],
    [
      "the right count of names in the wrong order",
      { ...model, featureNames: [...model.featureNames].reverse() },
    ],
  ];

  it.each(foreign)("refuses %s", (_, value) => {
    expect(validateModel(value)).toBeNull();
  });

  it("refuses a duplicated feature name", () => {
    const names = [...model.featureNames];
    names[1] = names[0]!;
    expect(validateModel({ ...model, featureNames: names })).toBeNull();
  });
});
