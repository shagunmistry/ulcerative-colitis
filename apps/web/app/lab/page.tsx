import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { External } from "@/components/External";
import { Page } from "@/components/Page";
import { CohortMetrics } from "@/components/lab/CohortMetrics";
import { LabNav } from "@/components/lab/LabNav";
import { SampleResult } from "@/components/lab/SampleResult";
import { StandingNote } from "@/components/lab/StandingNote";
import { featureSize, score, validateModel } from "@/lib/lab/compute";
import { imageToVector } from "@/lib/lab/features";
import type { LabResult, LabModel, LabSample } from "@/lib/lab/model";
import modelFile from "@/lib/lab/model.json";
import { decodePng } from "@/lib/lab/png";
import sampleFile from "@/lib/lab/samples.json";
import { validateSamples } from "@/lib/lab/samples";
import { pageMetadata } from "@/meta";

export const metadata = pageMetadata(
  "Model lab",
  "A small model trained on a public dataset of colonoscopy images, shown openly: its cohort metrics, its limits, and the samples it gets wrong.",
  "lab",
);

const HUGGING_FACE = "https://huggingface.co/shagunmistry/ucml-hyper-kvasir-baseline";

const h2 = "display mt-14 scroll-mt-32 text-3xl";
const prose = "mt-3 max-w-prose";

/**
 * Runs the published model on one committed sample: decode the PNG the page also
 * shows, turn it into features the way the Python trainer does, apply the weights.
 * A missing or unreadable file hides that sample instead of inventing a number.
 */
function runSample(model: LabModel, sample: LabSample): LabResult | null {
  try {
    const image = decodePng(readFileSync(join(process.cwd(), "public", sample.pixels)));
    if (image.width !== sample.size || image.height !== sample.size) return null;
    return score(model, imageToVector(image.gray, sample.size));
  } catch {
    return null;
  }
}

function Empty() {
  return (
    <Page
      title="Model lab"
      intro="A small model trained on a public dataset, shown openly so the process is visible."
    >
      <LabNav current="model" />
      <p className="mt-8 max-w-prose border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)]">
        The published model file is missing or not in the shape this page expects, so nothing is shown. The page hides
        the demo rather than display numbers that cannot be traced back to a published model.
      </p>
      <p className="mt-4 max-w-prose text-[var(--ink-soft)]">
        Every number here comes from a model file that carries its own dataset citation. Without that file there is
        nothing honest to show.
      </p>
    </Page>
  );
}

export default function Lab() {
  const model = validateModel(modelFile);
  if (!model) return <Empty />;

  const size = featureSize(model);
  const samples = validateSamples(sampleFile)
    .map((sample) => ({ sample, result: runSample(model, sample) }))
    .filter((entry): entry is { sample: LabSample; result: LabResult } => entry.result !== null);

  return (
    <Page
      title="Model lab"
      intro="A small model trained on a public dataset of colonoscopy images, shown here so the process is visible: the data it learned from, the numbers it scored, and the samples it still gets wrong."
    >
      <LabNav current="model" />
      <section>
        <h2 className={h2}>What this is</h2>
        <p className={prose}>
          This is a deliberately plain model: it looks at a small grayscale copy of an endoscopy image and gives one
          number, how much the image looks like the dataset&rsquo;s abnormal class. It was trained on HyperKvasir, a
          public dataset of gastrointestinal endoscopy images released under a Creative Commons licence, and it is
          published openly with its model card at{" "}
          <External href={HUGGING_FACE}>Hugging Face</External>.
        </p>
        <p className={prose}>
          It is not a medical device and it never looks at your images: there is no way to give it one. It runs only on
          a handful of sample images committed with this page, so you can see what it does, including where it is
          wrong.
        </p>
        <StandingNote className="mt-6 max-w-prose" />
      </section>

      <section>
        <h2 className={h2}>Published cohort metrics</h2>
        <p className={prose}>
          These are the model&rsquo;s own published results, measured once on images held out of training. They
          describe how it behaved on a group of images, not what any one image or person means.
        </p>
        <CohortMetrics model={model} />
      </section>

      <section>
        <h2 className={h2}>Illustrative demo</h2>
        <p className={prose}>
          Each sample below is turned into <span className="timecode">{size * size + 2 * size}</span> numbers: a{" "}
          <span className="timecode">
            {size}×{size}
          </span>{" "}
          grayscale image&rsquo;s pixels, then the mean and spread of each row. Those numbers are multiplied by the
          published weights and passed through a logistic curve. That is the whole model. This page repeats that
          arithmetic in your browser on the same committed image files, so the number you see is the model&rsquo;s own
          output, not a saved answer.
        </p>
        <p className="slug mt-3 max-w-prose text-[var(--ink-soft)]">
          These six images were picked by hand to show a spread of outputs, including two the model gets wrong. They
          are not a random sample, so do not read them as the accuracy above. Sample images: HyperKvasir, CC BY 4.0 —{" "}
          <a href="/lab/samples/ATTRIBUTION.md" className="underline underline-offset-4">
            attribution and licence
          </a>
          .
        </p>

        {samples.length > 0 ? (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {samples.map(({ sample, result }) => (
              <SampleResult key={sample.id} sample={sample} result={result} />
            ))}
          </div>
        ) : (
          <p className="mt-6 max-w-prose border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)]">
            The sample images are missing or unreadable, so the demo is hidden. The published metrics above still
            stand on their own.
          </p>
        )}
      </section>

      <section>
        <h2 className={h2}>Limitations</h2>
        <p className={prose}>These are the model&rsquo;s own stated limits, unchanged:</p>
        <ul className="mt-3 max-w-prose list-disc space-y-2 pl-5">
          {model.limitations.map((limitation) => (
            <li key={limitation}>{limitation}</li>
          ))}
        </ul>
        <p className={prose}>
          Read the <Link href="/disclaimer" className="text-[var(--source)] underline underline-offset-4">disclaimer</Link>{" "}
          for what this site does and does not offer, and the{" "}
          <External href={HUGGING_FACE}>model card</External> for the full published record.
        </p>
        <p className="slug mt-6 max-w-prose text-[var(--ink-soft)]">
          These weights were exported from the training artifact whose sha256 is{" "}
          <span className="timecode break-all">{model.sourceArtifactHash}</span>. Every percentage on this page is recomputed
          from them and the committed images, not saved from the training run.
        </p>
      </section>
    </Page>
  );
}
