/**
 * The published model, scored in the browser: plain arithmetic, no libraries.
 *
 * A logistic model is just a dot product and a sigmoid, so there is nothing to hide
 * and nothing to fetch. Everything here is pure: given the same weights and the same
 * feature vector it returns the same number, on a server, in a test or in a tab.
 */
import { featureNames, sizeFromFeatureNames, vectorLength } from "./features";
import type { LabModel, LabResult } from "./model";

/** The class the model's number always refers to: the dataset's abnormal side. */
export const POSITIVE_LABEL = "pathological findings";

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isText = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

const isUnitInterval = (value: unknown): value is number => isFiniteNumber(value) && value >= 0 && value <= 1;

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;

/** Rounds to a number of decimal places, half away from zero. */
export function round(value: number, places: number): number {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

/**
 * Checks a parsed `model.json` and returns it, or null when the file is missing,
 * foreign or damaged — which is the signal for the page's honest empty state.
 */
export function validateModel(value: unknown): LabModel | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const candidate = value as Partial<LabModel>;

  const { featureNames: names, coefficients, intercept, datasetCitation, trainedOn, limitations, sourceArtifactHash, metrics } =
    candidate;
  if (!Array.isArray(names) || names.length === 0) return null;
  if (!names.every(isText) || new Set(names).size !== names.length) return null;
  if (!Array.isArray(coefficients) || coefficients.length !== names.length) return null;
  if (!coefficients.every(isFiniteNumber)) return null;
  if (!isFiniteNumber(intercept)) return null;
  if (!isText(datasetCitation) || !isText(trainedOn)) return null;
  if (!Array.isArray(limitations) || limitations.length === 0 || !limitations.every(isText)) return null;
  if (typeof sourceArtifactHash !== "string" || !/^[0-9a-f]{64}$/.test(sourceArtifactHash)) return null;
  if (typeof metrics !== "object" || metrics === null) return null;
  if (!isUnitInterval(metrics.rocAuc) || !isUnitInterval(metrics.accuracy) || !isUnitInterval(metrics.brier)) return null;
  if (typeof metrics.n !== "object" || metrics.n === null) return null;
  if (!isCount(metrics.n.train) || !isCount(metrics.n.test)) return null;
  // The weights only mean anything in the layout the trainer used.
  if (sizeFromFeatureNames(names) === null) return null;

  return candidate as LabModel;
}

/** The images behind the published metrics: the whole published cohort. */
export function cohortN(model: LabModel): number {
  return model.metrics.n.train + model.metrics.n.test;
}

/** The edge length of the grayscale image the model expects, e.g. 32. */
export function featureSize(model: LabModel): number {
  return sizeFromFeatureNames(model.featureNames) ?? Math.sqrt(model.featureNames.length + 1) - 1;
}

/** The logistic function, written out so the page's arithmetic is visible. */
export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/**
 * Scores one feature vector. Returns null rather than a number when the vector is
 * the wrong length or holds a non-finite value: a made-up answer would be worse
 * than none.
 */
export function score(model: LabModel, vector: readonly number[]): LabResult | null {
  if (vector.length !== model.coefficients.length) return null;
  let z = model.intercept;
  for (let i = 0; i < vector.length; i += 1) {
    const value = vector[i];
    if (!isFiniteNumber(value)) return null;
    z += model.coefficients[i]! * value;
  }
  const probability = sigmoid(z);
  return {
    label: POSITIVE_LABEL,
    probability: round(probability, 6),
    percent: round(probability * 100, 1),
    cohortN: cohortN(model),
    citation: model.datasetCitation,
  };
}

/** The feature names for a given edge length — re-exported so callers need one import. */
export { featureNames, vectorLength };
