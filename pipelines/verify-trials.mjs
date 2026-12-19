// Schema verifier for packages/evidence/data/trials.json.
// Exit 0 iff the snapshot is structurally valid; --live additionally re-queries
// ClinicalTrials.gov for the current active count and reports drift (warning only).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const LIVE = process.argv.includes("--live");
const PATH = join(import.meta.dirname, "..", "packages", "evidence", "data", "trials.json");

const NCT = /^NCT\d{8}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;
const PHASES = new Set(["1", "2", "3", "4", "combined", "n/a"]);

const errors = [];
const parse = (raw) => {
  try {
    return JSON.parse(raw);
  } catch (e) {
    errors.push(`trials.json is not valid JSON: ${e.message}`);
    process.exit(1);
  }
};

const snap = parse(readFileSync(PATH, "utf8"));

if (typeof snap.fetchedOn !== "string" || !ISO_DATE.test(snap.fetchedOn))
  errors.push(`fetchedOn must be an ISO date, got ${JSON.stringify(snap.fetchedOn)}`);
if (!Array.isArray(snap.trials)) errors.push("trials must be an array");

const seen = new Set();
let i = 0;
for (const t of snap.trials ?? []) {
  i++;
  const at = `trials[${i}] (${t?.nctId ?? "?"})`;
  if (typeof t.nctId !== "string" || !NCT.test(t.nctId)) errors.push(`${at}: nctId must match NCT\\d{8}`);
  else if (seen.has(t.nctId)) errors.push(`${at}: duplicate nctId`);
  else seen.add(t.nctId);
  for (const k of ["title", "sponsor", "status"])
    if (typeof t[k] !== "string" || t[k].trim() === "") errors.push(`${at}: ${k} must be a non-empty string`);
  if (!PHASES.has(t.phase)) errors.push(`${at}: phase "${t.phase}" not in the allowed union`);
  for (const k of ["startedOn", "completesOn"])
    if (t[k] != null && (typeof t[k] !== "string" || !MONTH.test(t[k])))
      errors.push(`${at}: ${k} must be YYYY-MM if present`);
  if (t.enrollment != null && (!Number.isInteger(t.enrollment) || t.enrollment < 0))
    errors.push(`${at}: enrollment must be a non-negative integer`);
}

if (errors.length) {
  console.error(`verify-trials: ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`verify-trials: snapshot OK — ${snap.trials.length} trials, fetched ${snap.fetchedOn}`);

if (LIVE) {
  const url =
    "https://clinicaltrials.gov/api/v2/studies?query.cond=ulcerative+colitis" +
    "&filter.advanced=AREA%5BOverallStatus%5D(RECRUITING%20OR%20ACTIVE_NOT_RECRUITING%20OR%20ENROLLING_BY_INVITATION%20OR%20NOT_YET_RECRUITING)" +
    "&countTotal=true&pageSize=1";
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { totalCount } = await res.json();
    const drift = totalCount - snap.trials.length;
    const msg = `live active count: ${totalCount} vs snapshot ${snap.trials.length} (drift ${drift >= 0 ? "+" : ""}${drift})`;
    if (drift !== 0) console.warn(`verify-trials: WARNING — registry has moved on since the snapshot; ${msg}. Re-run \`pnpm fetch:trials\`.`);
    else console.log(`verify-trials: ${msg}`);
  } catch (e) {
    console.warn(`verify-trials: WARNING — live check failed (${e.message}); snapshot validation above still passed.`);
  }
}
