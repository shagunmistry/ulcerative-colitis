import type { LabSample } from "./model";

const isText = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

function isSample(value: unknown): value is LabSample {
  if (typeof value !== "object" || value === null) return false;
  const sample = value as Partial<LabSample>;
  return (
    isText(sample.id) &&
    isText(sample.datasetLabel) &&
    (sample.side === "pathological" || sample.side === "normal") &&
    isText(sample.member) &&
    isText(sample.image) &&
    isText(sample.pixels) &&
    typeof sample.pixelsSha256 === "string" &&
    /^[0-9a-f]{64}$/.test(sample.pixelsSha256) &&
    Number.isInteger(sample.size) &&
    (sample.size as number) > 0
  );
}

/** Keeps only the samples that carry everything the page needs; a broken one is dropped. */
export function validateSamples(value: unknown): LabSample[] {
  return Array.isArray(value) ? value.filter(isSample) : [];
}
