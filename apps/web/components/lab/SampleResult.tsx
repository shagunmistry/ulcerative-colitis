import type { LabResult, LabSample } from "@/lib/lab/model";
import { StandingNote } from "./StandingNote";

/**
 * One committed sample, the model's answer on it, and the dataset's own label.
 * The sentence never changes: a cohort-level illustration, never a result about
 * the reader.
 */
export function SampleResult({ sample, result }: { sample: LabSample; result: LabResult }) {
  return (
    <figure className="border border-[var(--rule)] bg-[var(--paper-deep)] p-4">
      <div className="flex items-start gap-4">
        <div className="h-28 w-40 shrink-0 overflow-hidden rounded-sm border border-[var(--rule)] bg-[var(--paper)]">
          <img
            src={sample.image}
            alt={`HyperKvasir sample image: ${sample.datasetLabel}`}
            className="h-full w-full object-contain"
          />
        </div>
        <div className="shrink-0">
          <img
            src={sample.pixels}
            alt={`The ${sample.size} by ${sample.size} grayscale image the model sees`}
            className="h-16 w-16 rounded-sm border border-[var(--rule)] [image-rendering:pixelated]"
          />
          <p className="slug mt-1 whitespace-nowrap text-[var(--ink-soft)]">what it sees</p>
        </div>
      </div>
      <figcaption className="mt-4">
        <p className="max-w-prose">
          On this illustrative sample image, the model assigns{" "}
          <span className="timecode text-[var(--signal)]">{result.percent.toFixed(1)}%</span> to {result.label}.
        </p>
        <p className="slug mt-2 text-[var(--ink-soft)]">
          HyperKvasir&rsquo;s own label for this image: {sample.datasetLabel}.
        </p>
        <StandingNote className="mt-3 text-sm" />
      </figcaption>
    </figure>
  );
}
