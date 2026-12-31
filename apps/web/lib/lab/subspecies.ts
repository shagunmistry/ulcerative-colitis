/**
 * The committed shape of `lib/lab/subspecies.json`, written by
 * `pipelines/verify-subspecies.mjs` from the annotated sourmash gather table.
 *
 * Only the 60 most abundant rows are kept for the page; the full 256-row table is
 * public at `public/lab/subspecies/uc3011_annotated.csv`, and the verifier checks
 * that the two agree.
 */
export interface SubspeciesRow {
  /** UHGG cluster id, kept as text so leading zeros survive. */
  cluster: string;
  /** The catalogue's species label, or null when the cluster has none. */
  species: string | null;
  /** sourmash `f_unique_weighted`: share of the sample's k-mers assigned here. */
  fraction: number;
  /** Bases of the catalogue entry the sample covered. */
  intersectBp: number;
  /** Containment ANI for the match, in [0, 1]. */
  ani: number;
}

export interface SubspeciesSource {
  table: string;
  tableSha256: string;
  rows: number;
  csvHeader: string[];
  pipeline: string;
  thresholdBp: number;
}

export interface SubspeciesSample {
  run: string;
  biosample: string;
  sampleName: string;
  pipelineName: string;
  subject: string;
  sex: string;
  age: number;
  condition: string;
  bodySite: string;
  assay: string;
  cohort: string;
  collectedOn: string;
  country: string;
  platform: string;
  readPairs: number;
  archiveBytes: number;
  catalogueSignatures: number;
  overlappingSignatures: number;
  subspecies: number;
  assignedFraction: number;
  labeled: number;
  unlabeled: number;
  genusOnly: number;
  labeledFraction: number;
  unlabeledFraction: number;
}

export interface SubspeciesData {
  source: SubspeciesSource;
  sample: SubspeciesSample;
  rows: SubspeciesRow[];
}

const isText = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

const isFiniteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;

const isFraction = (value: unknown): value is number => isFiniteNumber(value) && value >= 0 && value <= 1;

function isRow(value: unknown): value is SubspeciesRow {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Partial<SubspeciesRow>;
  return (
    isText(row.cluster) &&
    (row.species === null || isText(row.species)) &&
    isFraction(row.fraction) &&
    (row.fraction as number) > 0 &&
    isCount(row.intersectBp) &&
    isFraction(row.ani)
  );
}

function isSource(value: unknown): value is SubspeciesSource {
  if (typeof value !== "object" || value === null) return false;
  const source = value as Partial<SubspeciesSource>;
  return (
    isText(source.table) &&
    typeof source.tableSha256 === "string" &&
    /^[0-9a-f]{64}$/.test(source.tableSha256) &&
    isCount(source.rows) &&
    Array.isArray(source.csvHeader) &&
    source.csvHeader.length > 0 &&
    source.csvHeader.every(isText) &&
    isText(source.pipeline) &&
    isCount(source.thresholdBp)
  );
}

function isSample(value: unknown): value is SubspeciesSample {
  if (typeof value !== "object" || value === null) return false;
  const sample = value as Partial<SubspeciesSample>;
  const text = [
    sample.run,
    sample.biosample,
    sample.sampleName,
    sample.pipelineName,
    sample.subject,
    sample.sex,
    sample.condition,
    sample.bodySite,
    sample.assay,
    sample.cohort,
    sample.collectedOn,
    sample.country,
    sample.platform,
  ];
  return (
    text.every(isText) &&
    isCount(sample.age) &&
    isCount(sample.readPairs) &&
    isCount(sample.archiveBytes) &&
    isCount(sample.catalogueSignatures) &&
    isCount(sample.overlappingSignatures) &&
    isCount(sample.subspecies) &&
    isFraction(sample.assignedFraction) &&
    isCount(sample.labeled) &&
    isCount(sample.unlabeled) &&
    isCount(sample.genusOnly) &&
    isFraction(sample.labeledFraction) &&
    isFraction(sample.unlabeledFraction)
  );
}

/**
 * Checks a parsed `subspecies.json` and returns it, or null when the file is
 * missing, foreign or damaged — the signal for the page's honest empty state.
 * The rows must be unique, in descending abundance and at or above the match
 * threshold, so a shuffled or fabricated table cannot pass as this one.
 */
export function validateSubspecies(value: unknown): SubspeciesData | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const candidate = value as Partial<SubspeciesData>;
  if (!isSource(candidate.source) || !isSample(candidate.sample)) return null;
  if (!Array.isArray(candidate.rows) || candidate.rows.length < 25 || candidate.rows.length > 60) return null;
  if (!candidate.rows.every(isRow)) return null;

  const { rows, sample, source } = candidate;
  if (new Set(rows.map((row) => row.cluster)).size !== rows.length) return null;
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i]!.fraction > rows[i - 1]!.fraction) return null;
  }
  if (rows.some((row) => row.intersectBp < source.thresholdBp)) return null;
  if (source.rows !== sample.subspecies) return null;

  const total = rows.reduce((sum, row) => sum + row.fraction, 0);
  if (total > sample.assignedFraction + 1e-9) return null;
  if (sample.labeled + sample.unlabeled !== sample.subspecies) return null;
  if (sample.genusOnly > sample.labeled) return null;
  if (Math.abs(sample.labeledFraction + sample.unlabeledFraction - sample.assignedFraction) > 1e-9) return null;

  return candidate as SubspeciesData;
}

/** How a row is named on the page: the species when known, otherwise its cluster id. */
export function rowLabel(row: SubspeciesRow): string {
  return row.species ?? `Unclassified UHGG cluster ${row.cluster}`;
}
