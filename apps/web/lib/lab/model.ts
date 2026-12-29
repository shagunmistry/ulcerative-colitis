/**
 * The committed shape of `lib/lab/model.json`, written by `ml/scripts/export_web.py`.
 *
 * That file is the only bridge between the Python workspace and the site: it holds the
 * published model's weights, the citation they belong to and the cohort metrics that were
 * reported on the held-out split. Nothing here is fetched at runtime.
 */
export interface LabMetrics {
  /** ROC-AUC on the held-out test split, in [0, 1]. */
  rocAuc: number;
  /** Accuracy on the held-out test split, in [0, 1]. */
  accuracy: number;
  /** Brier (mean squared error) on the held-out test split, in [0, 1]; lower is better. */
  brier: number;
  /** Images in the published split. */
  n: { train: number; test: number };
}

export interface LabModel {
  /**
   * One name per weight, in the order the trainer produced them:
   * `px_0…px_(size²−1)` row-major pixels, then `rowmean_0…`, then `rowstd_0…`.
   * The names double as the feature layout, so a foreign file fails validation.
   */
  featureNames: string[];
  /** Logistic weights, one per feature, rounded to six decimals at export time. */
  coefficients: number[];
  /** The model's bias term. */
  intercept: number;
  /** The dataset's own citation — every number on the lab page maps to it. */
  datasetCitation: string;
  /** `"data"` for a real training run, `"fixture"` for the seeded synthetic smoke run. */
  trainedOn: string;
  /** Verbatim lines from the model card, shown unchanged on the page. */
  limitations: string[];
  /** sha256 of the `model.json` artifact this file was exported from, for traceability. */
  sourceArtifactHash: string;
  metrics: LabMetrics;
}

/** A structured answer from the model: a cohort-level statistic, never a personal one. */
export interface LabResult {
  /** The class the probability refers to — always the dataset's abnormal class. */
  label: string;
  /** The model's probability for `label` on the given feature vector, rounded to six decimals. */
  probability: number;
  /** The same probability as a percentage to one decimal, for display. */
  percent: number;
  /** Images behind the published metrics (train + test). */
  cohortN: number;
  /** The dataset citation every number on the page maps back to. */
  citation: string;
}

/** One committed sample image from the published dataset, with its own attribution. */
export interface LabSample {
  /** Stable id, also the base name of its two files. */
  id: string;
  /** The dataset's own class label, in the dataset's words — not our reading of the image. */
  datasetLabel: string;
  /** Which side of the binary task the dataset puts it on. */
  side: "pathological" | "normal";
  /** Where it sits in the published archive, so anyone can find it again. */
  member: string;
  /** Display copy, downscaled for the web. */
  image: string;
  /** Exactly the grayscale 32x32 image the trainer computed, which the browser also reads. */
  pixels: string;
  /** sha256 of the `pixels` file, so a swapped image cannot pass unnoticed. */
  pixelsSha256: string;
  /** Width and height of the grayscale image the model sees. */
  size: number;
}
