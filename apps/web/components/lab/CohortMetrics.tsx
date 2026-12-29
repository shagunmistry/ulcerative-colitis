import { External } from "@/components/External";
import { cohortN } from "@/lib/lab/compute";
import type { LabModel } from "@/lib/lab/model";

const fixed = (value: number, places: number) => value.toFixed(places);

/** Splits a citation into its text and a trailing address, so the paper can be opened. */
function Citation({ text }: { text: string }) {
  const match = /^(.*?)(https?:\/\/\S+)$/.exec(text.trim());
  if (!match) return <>{text}</>;
  return (
    <>
      {match[1]}
      <External href={match[2]!}>{match[2]}</External>
    </>
  );
}

const stats = (model: LabModel) => [
  { label: "ROC-AUC", value: fixed(model.metrics.rocAuc, 3), note: "how well it separates the two classes; 0.5 is a coin toss" },
  { label: "Accuracy", value: fixed(model.metrics.accuracy, 3), note: "share of held-out images it labels as the dataset does" },
  { label: "Brier score", value: fixed(model.metrics.brier, 3), note: "squared error of its probabilities; lower is better" },
  { label: "Images", value: cohortN(model).toLocaleString("en-US"), note: "in the published cohort" },
];

/**
 * The published numbers, exactly as the training report recorded them, with the
 * split they were measured on and the citation they belong to.
 */
export function CohortMetrics({ model }: { model: LabModel }) {
  const { n } = model.metrics;
  return (
    <div className="mt-6 border border-[var(--rule)] bg-[var(--paper-deep)] p-5">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        {stats(model).map((stat) => (
          <div key={stat.label}>
            <dt className="slug text-[var(--ink-soft)]">{stat.label}</dt>
            <dd className="timecode mt-1 text-2xl text-[var(--signal)]">{stat.value}</dd>
            <dd className="mt-1 text-xs text-[var(--ink-soft)]">{stat.note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 max-w-prose text-sm text-[var(--ink-soft)]">
        Measured on <span className="timecode">{n.test.toLocaleString("en-US")}</span> held-out images that did not
        train the model; the other <span className="timecode">{n.train.toLocaleString("en-US")}</span> did.{" "}
        {model.trainedOn === "data" ? "It was trained on the real dataset." : "It was trained on a seeded synthetic stand-in, not real images."}
      </p>
      <p className="mt-4 max-w-prose border-t border-[var(--rule)] pt-4 text-sm">
        <span className="slug text-[var(--ink-soft)]">Source for every number above: </span>
        <Citation text={model.datasetCitation} />
      </p>
    </div>
  );
}
