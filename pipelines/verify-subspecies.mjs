// Checks that the trimmed subspecies table on the lab page still agrees with the
// full annotated CSV, and that its headline numbers are the ones recomputed here.
// No network: the source record is pinned below and the CSV is committed.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CSV = join(root, "apps/web/public/lab/subspecies/uc3011_annotated.csv");
const TABLE_JSON = join(root, "apps/web/lib/lab/subspecies.json");

// Read from the ENA/SRA filereport for SRR5935887 on 2026-12-31:
// https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRR5935887&result=read_run
const RECORD = {
  run: "SRR5935887",
  biosample: "SAMN07509588",
  sampleName: "C3003C9",
  subject: "3003",
  readPairs: 8_976_262,
  archiveBytes: 426_637_553 + 438_166_837,
  thresholdBp: 15_000,
};

const problems = [];
const check = (ok, message) => {
  if (!ok) problems.push(message);
};
const close = (a, b, tolerance = 1e-9) => Math.abs(a - b) <= tolerance;

const text = readFileSync(CSV, "utf8");
const data = JSON.parse(readFileSync(TABLE_JSON, "utf8"));
const lines = text.trim().split(/\r?\n/);
const header = lines.shift().split(",");
const expectedHeader = ["name", "species", "f_unique_weighted", "intersect_bp", "query_containment_ani"];
check(
  header.length === expectedHeader.length && header.every((name, i) => name === expectedHeader[i]),
  `CSV header changed: ${header.join(",")}`,
);

const rows = lines.map((line, index) => {
  const fields = line.split(",");
  if (fields.length !== expectedHeader.length) problems.push(`row ${index + 2}: ${fields.length} fields`);
  const [name, species, f, bp, ani] = fields;
  const row = {
    cluster: name,
    species: species || null,
    fraction: Number(f),
    intersectBp: Number(bp),
    ani: Number(ani),
  };
  if (!row.cluster) problems.push(`row ${index + 2}: no cluster id`);
  if (!Number.isFinite(row.fraction) || row.fraction <= 0 || row.fraction > 1)
    problems.push(`row ${index + 2}: fraction ${f}`);
  if (!Number.isInteger(row.intersectBp) || row.intersectBp < RECORD.thresholdBp)
    problems.push(`row ${index + 2}: overlap ${bp}`);
  if (!Number.isFinite(row.ani) || row.ani < 0 || row.ani > 1) problems.push(`row ${index + 2}: ANI ${ani}`);
  return row;
});

check(new Set(rows.map((row) => row.cluster)).size === rows.length, "CSV has duplicate cluster ids");
check(rows.length === data.source.rows, `CSV has ${rows.length} rows, JSON says ${data.source.rows}`);
check(rows.length === data.sample.subspecies, `CSV has ${rows.length} rows, sample says ${data.sample.subspecies}`);

const hash = createHash("sha256").update(text).digest("hex");
check(hash === data.source.tableSha256, `CSV sha256 ${hash} does not match ${data.source.tableSha256}`);
check(data.source.thresholdBp === RECORD.thresholdBp, "threshold does not match the pinned run record");
check(data.source.pipeline.includes("4.10.0"), "pipeline version changed");

for (const [key, value] of Object.entries(RECORD)) {
  if (key === "thresholdBp") continue;
  check(data.sample[key] === value, `sample.${key} is ${data.sample[key]}, expected ${value}`);
}

const sorted = [...rows].sort((a, b) => b.fraction - a.fraction);
const total = sorted.reduce((sum, row) => sum + row.fraction, 0);
const labeled = sorted.filter((row) => row.species);
const unlabeled = sorted.filter((row) => !row.species);
const genusOnly = labeled.filter((row) => row.species.startsWith("g__")).length;
const sum = (list) => list.reduce((value, row) => value + row.fraction, 0);

check(close(total, data.sample.assignedFraction), `assigned fraction ${total} != ${data.sample.assignedFraction}`);
check(labeled.length === data.sample.labeled, `labeled ${labeled.length} != ${data.sample.labeled}`);
check(unlabeled.length === data.sample.unlabeled, `unlabeled ${unlabeled.length} != ${data.sample.unlabeled}`);
check(genusOnly === data.sample.genusOnly, `genus-only ${genusOnly} != ${data.sample.genusOnly}`);
check(close(sum(labeled), data.sample.labeledFraction), "labeled fraction changed");
check(close(sum(unlabeled), data.sample.unlabeledFraction), "unlabeled fraction changed");

check(data.rows.length <= 60 && data.rows.length >= 25, "trimmed table must hold 25 to 60 rows");
check(data.rows.some((row) => row.species === null), "trimmed table lost every unlabeled row");
for (let i = 0; i < data.rows.length; i += 1) {
  const kept = data.rows[i];
  const source = sorted[i];
  if (!source) {
    problems.push(`trimmed row ${i + 1} has no source row`);
    continue;
  }
  check(kept.cluster === source.cluster, `row ${i + 1} is ${kept.cluster}, expected ${source.cluster}`);
  check(kept.species === source.species, `row ${i + 1} species label changed`);
  check(close(kept.fraction, source.fraction), `row ${i + 1} fraction changed`);
  check(kept.intersectBp === source.intersectBp, `row ${i + 1} overlap changed`);
  check(close(kept.ani, source.ani), `row ${i + 1} ANI changed`);
}

if (problems.length) {
  console.error(`${problems.length} problems in the subspecies table:\n${problems.join("\n")}`);
  process.exit(1);
}
console.log(
  `Subspecies table agrees: ${rows.length} rows, ${labeled.length} labeled, ${unlabeled.length} unlabeled, ` +
    `${(total * 100).toFixed(1)}% assigned; trimmed ${data.rows.length} rows match the CSV.`,
);
