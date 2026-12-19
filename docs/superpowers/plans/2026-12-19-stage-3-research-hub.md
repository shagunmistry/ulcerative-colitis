# Stage 3 Implementation Plan — Research & Trials Hub

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task. Do not push to `main` without the owner's go-ahead.

**Goal:** Build `/research`: a living, sourced map of active ulcerative-colitis clinical trials; a monthly "what's new" digest fed by PubMed; and two-way links between the pipeline's mechanism classes and both the existing topics and the simulator.

**Architecture:** Data is snapshotted into the repo (like the rest of the evidence) by `pipelines/` scripts and verified by CI-equivalent checks — pages render static JSON, no runtime API calls. Mechanism classification is editorial: fetched trial fields can't provide it, so a small annotated sidecar maps NCT ids/classes, guarded by tests. The digest is hand-curated from an automated shortlist.

**Tech stack:** Existing + `ClinicalTrials.gov API v2` (no key) and `PubMed E-utilities` (already used by `verify-evidence`). No npm/DB additions.

## Global constraints

- Every trial card links its NCT page; every digest item links its PMID. Nothing restates sponsor claims as our own.
- Pipeline ("not yet approved") mechanisms always render in `--signal` orange with the standing caveat.
- Snapshots are committed data, dated; the page shows the snapshot date, so staleness is honest and visible.

## Review focus

- `verify:trials` passes offline against the committed snapshot (schema only) and online on demand (re-fetch count matches).
- A trials page with 0 results (empty snapshot) renders a calm empty state, not a crash.
- Every `mechanism → topic anchor` link resolves to a real `id` on `/understand` (test, not eyeball).
- Simulator share links survive a hard reload and encode/decode losslessly (round-trip test).

---

### Task 1: Fetch pipeline

**Files:** Create `pipelines/fetch-trials.mjs`; modify root `package.json` (add `"fetch:trials": "node pipelines/fetch-trials.mjs"`).

**Produces:** Writes `packages/evidence/data/trials.json` — fetched via `https://clinicaltrials.gov/api/v2/studies?query.cond=ulcerative+colitis&pageSize=1000&fields=NCTId,BriefTitle,OverallStatus,Phase,StartDateDate,CompletionDateDate,LeadSponsorName,EnrollmentCount&format=json`, mapped to minimal records, deduped, sorted by NCT id, with `{ "fetchedOn": "YYYY-MM-DD", "trials": [...] }`. Skips records whose `OverallStatus` is not an active status (the same allowlist as the verifier).

- [ ] Manual run: `pnpm fetch:trials`, inspect diff, expect ~150–200 records. No test (network script); the *next* task tests its output.
- [ ] Commit: `feat(research): snapshot active UC trials from ClinicalTrials.gov`

### Task 2: Snapshot schema + verifier

**Files:** Create `pipelines/verify-trials.mjs`; modify `package.json` (`"verify:trials"`), `packages/evidence/package.json` if it needs `resolveJsonModule` (check `tsconfig.base.json`), `packages/evidence/src/trials.ts`, test `packages/evidence/test/trials.test.ts`.

**Produces:**

```ts
export interface Trial {
  nctId: string;            // /^NCT\d{8}$/
  title: string;
  phase: "1" | "2" | "3" | "4" | "combined" | "n/a";
  status: string;
  sponsor: string;
  startedOn?: string;       // YYYY-MM
  completesOn?: string;
  enrollment?: number;
}
export const ACTIVE_STATUSES: string[];   // "Recruiting", "Active, not recruiting", "Enrolling by invitation", "Not yet recruiting"
export function activeTrials(): Trial[];  // filters snapshot to ACTIVE_STATUSES, memoised
export function byPhase(): Record<Trial["phase"], Trial[]>;
export function byMechanism(): { cls: string; trials: Trial[] }[];  // joins ANNOTATIONS
export function snapshotDate(): string;
```

- [ ] `verify-trials.mjs` exits 1 unless: every `nctId` matches the pattern, every `title`/`sponsor`/`status` non-empty, `fetchedOn` present, no duplicate NCT ids, and (network mode only, `--live` flag) the API reports the same active count.
- [ ] Tests: schema assumptions (import the committed snapshot); `activeTrials` filters; `byPhase` buckets are exhaustive and disjoint; empty-snapshot edge case. Run, expect failure, implement, pass.
- [ ] Commit: `feat(research): trials snapshot schema, selectors and verifier`

### Task 3: Mechanism annotations (editorial sidecar)

**Files:** Create `packages/evidence/src/trial-annotations.ts`, test `packages/evidence/test/trials.test.ts` (extend).

**Produces:**

```ts
export type Mechanism =
  | "tl1a" | "il23" | "il1223" | "integrin" | "jak" | "tyk2"
  | "sip" | "tnf" | "microbiome" | "small-molecule-other" | "unclassified";
export const MECHANISMS: { id: Mechanism; label: string; pipeline: boolean; topicAnchor?: string }[];
/** pipeline=true means no approved UC therapy in this class yet (orange). */
export const ANNOTATIONS: { nctId: string; mechanism: Mechanism; note?: string }[];
```

Seed from the 2026 landscape: the ~17 named programs — e.g. TL1A programs, guselkumab/risankizumab/mirikizumab (`il23`), UST (`il1223`), vedolizumab/carotegrast (`integrin`), upadacitinib (`jak`), deucravacitinib-class (`tyk2`), ozanimod/etrasimod (`sip`), anti‑TNF biosimilars (`tnf`), live biotherapeutic consortia (`microbiome`). Anchors: `il23`→`immune`, `tl1a`→`immune`, `integrin`→`trafficking` topic, `microbiome`→`fmt`/`butyrate`, `tnf`→`cytokine`, etc.

- [ ] Tests: every annotation's `nctId` exists in the snapshot; every `topicAnchor` resolves to a real `TOPICS` id via `topicHref`; every pipeline mechanism carries a caveat string. Run, expect failure, implement, pass.
- [ ] Commit: `feat(research): annotate trial mechanisms with topic anchors`

### Task 4: Trials hub pages

**Files:** Create `apps/web/app/research/page.tsx`, `apps/web/app/research/trials/page.tsx`, `apps/web/components/research/{TrialCard.tsx,PhaseChart.tsx,MechanismMap.tsx}`; modify `apps/web/components/Header.tsx` (nav gains "Research"), `apps/web/components/Footer.tsx`.

- [ ] `/research` index: what this hub is, snapshot date, links to trials and what's-new.
- [ ] `/research/trials`: `PhaseChart` (SVG bars, counts per phase), grouped by mechanism via `byMechanism()`; pipeline mechanisms render orange with the caveat + link to the matching `/understand#anchor`; each `TrialCard` links `https://clinicaltrials.gov/study/<NCT>`; unclassified collapses under a muted heading.
- [ ] Tests where logic exists: none new in web (render-only) — rely on the existing `pnpm --filter @uc/web build` + browser pass.
- [ ] Browser check: 390/1440, both themes, empty-state with a trimmed snapshot, external links marked `(external)`.
- [ ] Commit: `feat(research): trials hub with phase chart and mechanism map`

### Task 5: "What's new" digest

**Files:** Create `pipelines/fetch-whats-new.mjs` (`"fetch:whats-new"` script), `packages/evidence/src/whatsnew.ts`, test `packages/evidence/test/whatsnew.test.ts`, `apps/web/app/research/whats-new/page.tsx`; modify `apps/web/app/feed.xml/route.ts`.

**Produces:** The pipeline script queries E-utilities (`esearch` `db=pubmed`, UC + current month, reviews + clinical trials) and writes `packages/evidence/data/whats-new.json` — a *shortlist only*. `whatsnew.ts` holds the hand-curated `Digest` (`{ id, month, items: { title, takeaway, sourceId | pmid }[] }`); curating means editing this file down to ≤10 items, each with a one-line plain-language takeaway.

- [ ] Tests: every item's source resolves (pmid pattern or known sourceId); takeaways ≤22 words/sentence rule; items unique per month. Run, expect failure, implement, pass.
- [ ] Page: latest month on top, archive by month, each item links PubMed. `feed.xml` route gains recent digest items (with the existing feed's URL scheme).
- [ ] Commit: `feat(research): monthly what's-new digest with PubMed shortlist pipeline`

### Task 6: Simulator scenario sharing

**Files:** Modify `packages/sim/src/index.ts` (add `encodeScenario`/`decodeScenario`), test in `packages/sim` (check existing test setup; add if none); modify `apps/web/components/Simulator.tsx`.

**Produces:** Lossy-free URL codec:

```ts
export function encodeScenario(s: Scenario): string;
// e.g. "d365-s0.6-t150.4-c0.2x1..." → parseable, ≤ ~200 chars for defaults
export function decodeScenario(hash: string): Scenario | null;  // null → fall back to DEFAULT_SCENARIO
```

`Simulator.tsx`: on mount read `window.location.search` (`s=` param), `decodeScenario`, apply; "Share this setup" button copies `location.href` (with `navigator.clipboard`, fallback to showing the URL). `useEffect` syncs the param when the user changes controls (debounced, `replaceState`).

- [ ] Tests: `decode(encode(s)) === s` for a fixture set (default scenario, 3 triggers, 5 treatments, extremes 0 and 1, strength 0.5); `decode("garbage")` → null → default; `decode("")` → null. Run, expect failure, implement, pass.
- [ ] Browser check: copy link → new tab → exact scenario; garbage param → default, no console errors; works offline.
- [ ] Commit: `feat(simulator): shareable scenario URLs`

### Task 7: Simulator ↔ research cross-links

**Files:** Modify `packages/evidence/src/trial-annotations.ts` (add `simTherapy?: TherapyId` to `MECHANISMS` — value lives in `@uc/sim`, so keep the mapping in the web app instead if cross-package typing is awkward: prefer `apps/web/lib/research/links.ts` mapping `Mechanism → TherapyId`), `apps/web/components/Simulator.tsx`.

- [ ] "Pipeline classes" panel on the simulator: chips per pipeline mechanism, orange (`--signal`), each linking `/research/trials#<mechanism>`; chip click on a mapped class toggles the matching existing therapy (`microbial`, `cytokine`, `trafficking`) with the standing illustrative caveat unchanged.
- [ ] Tests: the `links.ts` map only contains mechanisms marked `pipeline` or approved, values are valid `TherapyId`s (import from `@uc/sim`). Run, expect failure, implement, pass.
- [ ] Commit: `feat(simulator): link pipeline mechanism classes to trials hub`

### Task 8: Docs + full verification pass

**Files:** Modify `README.md` (Layout + the fetch/verify scripts), `CONTRIBUTING.md` (how to run `fetch:trials` / curation workflow for whatsnew), `docs/superpowers/plans/2026-12-19-stage-2-patient-tools.md` links if nav changed.

- [ ] `pnpm install && pnpm test && pnpm typecheck && pnpm build && pnpm verify:evidence && pnpm verify:links && pnpm verify:trials && pnpm verify:trials -- --live` (last one needs network).
- [ ] Browser sweep of every new route, both themes, 390/1440, offline (PWA), no console errors.
- [ ] Commit: `docs: stage 3 research hub`

## Refresh cadence (owner decision at review)

- Trials snapshot: manual `pnpm fetch:trials` monthly, or a Hermes-VM cron opening a PR when the diff is non-empty.
- Digest: manual — the whole point is the curation step; the script only proposes.