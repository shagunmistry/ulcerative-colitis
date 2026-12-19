// Fetches active ulcerative colitis trials from ClinicalTrials.gov API v2 and
// writes a stable, pretty-printed snapshot to packages/evidence/data/trials.json.
// Run: node pipelines/fetch-trials.mjs   (Node 24+, global fetch)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const API = "https://clinicaltrials.gov/api/v2/studies";
const FIELDS = "NCTId,BriefTitle,OverallStatus,Phase,StartDate,CompletionDate,LeadSponsor,EnrollmentCount";

// Active (ongoing or about to start) recruitmement statuses — suspended/terminated/withdrawn/completed excluded.
export const ACTIVE_STATUSES = [
  "RECRUITING",
  "ACTIVE_NOT_RECRUITING",
  "ENROLLING_BY_INVITATION",
  "NOT_YET_RECRUITING",
];

// v2 designModule.phases mapping (documented):
//   [EARLY_PHASE1]            -> "1"
//   [PHASE1]..[PHASE4] alone  -> "1".."4"
//   any combination of >1     -> "combined"  (e.g. PHASE1/PHASE2)
//   [NA] / missing / empty   -> "n/a"
export function mapPhases(phases) {
  if (!Array.isArray(phases) || phases.length === 0) return "n/a";
  if (phases.includes("EARLY_PHASE1")) return "1";
  if (phases.length > 1) return "combined";
  const single = { PHASE1: "1", PHASE2: "2", PHASE3: "3", PHASE4: "4" }[phases[0]];
  return single ?? "n/a";
}

const month = (d) => (d && /^\d{4}-\d{2}/.test(d) ? d.slice(0, 7) : undefined);

export function toRecord(study) {
  const proto = study.protocolSection ?? {};
  const status = proto.statusModule ?? {};
  const design = proto.designModule ?? {};
  return {
    nctId: proto.identificationModule?.nctId,
    title: proto.identificationModule?.briefTitle,
    phase: mapPhases(design.phases),
    status: status.overallStatus,
    sponsor: proto.sponsorCollaboratorsModule?.leadSponsor?.name,
    startedOn: month(status.startDateStruct?.date),
    completesOn: month(status.completionDateStruct?.date),
    ...(design.enrollmentInfo?.count != null && { enrollment: design.enrollmentInfo.count }),
  };
}

async function fetchPage(pageToken, attempt = 1) {
  const url = new URL(API);
  url.searchParams.set("query.cond", "ulcerative colitis");
  url.searchParams.set("pageSize", "500");
  url.searchParams.set("fields", FIELDS);
  url.searchParams.set("format", "json");
  if (pageToken) url.searchParams.set("pageToken", pageToken);
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (res.status === 429 || res.status >= 500) {
    if (attempt > 5) throw new Error(`ClinicalTrials.gov returned ${res.status} after retries`);
    const delay = attempt * attempt * 1000;
    console.error(`${res.status}, retry ${attempt}/5 in ${delay}ms`);
    await new Promise((r) => setTimeout(r, delay));
    return fetchPage(pageToken, attempt + 1);
  }
  if (!res.ok) throw new Error(`ClinicalTrials.gov returned ${res.status}`);
  return res.json();
}

const trials = [];
let pageToken;
let pages = 0;
do {
  const page = await fetchPage(pageToken);
  pages++;
  for (const s of page.studies ?? []) {
    const rec = toRecord(s);
    if (ACTIVE_STATUSES.includes(rec.status)) trials.push(rec);
  }
  pageToken = page.nextPageToken;
  console.error(`page ${pages}: +${page.studies?.length ?? 0} (kept ${trials.length} active so far)`);
} while (pageToken);

// Drop any malformed record defensively, then dedupe + sort for a stable snapshot.
const seen = new Set();
const clean = trials.filter((t) => {
  if (!/^NCT\d{8}$/.test(t.nctId ?? "") || !t.title || !t.sponsor || !t.status) return false;
  if (seen.has(t.nctId)) return false;
  seen.add(t.nctId);
  return true;
});
clean.sort((a, b) => a.nctId.localeCompare(b.nctId));

const fetchedOn = new Date().toISOString().slice(0, 10);
const snapshot = { fetchedOn, trials: clean };

const out = join(import.meta.dirname, "..", "packages", "evidence", "data", "trials.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(snapshot, null, 2) + "\n");
console.log(`wrote ${clean.length} active trials (${pages} pages) to ${out}`);
