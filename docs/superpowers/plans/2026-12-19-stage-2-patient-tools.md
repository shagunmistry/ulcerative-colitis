# Stage 2 Implementation Plan — Patient Tools (local-first)

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task. Each task is one PR-sized commit or smaller. Do not push to `main` without the owner's go-ahead.

**Goal:** Ship `/urgent`, the local-first flare tracker, the appointment sheet, treatment deep-dive pages, and the eating guide — all with no backend, no accounts, no PHI leaving the device.

**Architecture:** All new *patient-entered* logic lives in `apps/web` as pure functions behind a storage interface (testable in Vitest without a DOM). All new *factual* content lives in `packages/evidence` with the existing source verification. Reuse the `Feedback.tsx` localStorage pattern (`readVote`/`saveVote` → `loadEntries`/`saveEntries`).

**Tech stack:** Existing only — Next.js 16, TS, Tailwind 3, Vitest. No new dependencies.

## Global constraints (unchanged from Stage 1)

- No claim without a source. No drug ranking across trials. Caveats never collapsed.
- `--source` red for sources/links, `--signal` orange for anything not to be taken as fact.
- No accounts, no third-party scripts beyond what exists, no new paid services, no PHI off-device.
- Old paths keep redirecting (`redirects.mjs`) — except the `/tools/:path*` wildcard, which must go before real tool pages ship.

## Review focus

- Tracker works with storage unavailable (private browsing): reads empty, writes no-op, UI never crashes.
- Appointment sheet prints on one page at default settings, both themes.
- Every drug-page fact renders its source; `pnpm verify:evidence` stays green.
- Keyboard-only use of every new form; 390px and 1440px, no horizontal scroll.

---

### Task 0: Un-redirect `/tools`

**Files:** Modify `apps/web/redirects.mjs`; test `apps/web/test/redirects.test.ts`.

- [ ] Test: `REDIRECTS` contains no source starting `/tools/` anymore; update the existing test that asserts the wildcard. Run, expect failure.
- [ ] Remove `"/tools/:path*"` from the `to("/", ...)` entry. Run `pnpm --filter @uc/web test`.
- [ ] Commit: `fix: stop redirecting /tools to allow real tools to ship`

### Task 1: `/urgent` page

**Files:** Create `apps/web/app/urgent/page.tsx`; modify `apps/web/components/Footer.tsx` (add "Get help now" link, marked urgent-red), `apps/web/redirects.mjs` (`/resources/emergency` → `/urgent`, before the wildcard), `apps/web/test/redirects.test.ts`.

**Produces:** A server page rendering `URGENT` from `@uc/evidence` verbatim: two lists (`emergency`, `urgent`) as plain `<ul>`, the NHS source link uncollapsed, prominent `/disclaimer` link, nothing interactive.

- [ ] Test: `REDIRECTS` maps `/resources/emergency` → `/urgent`. Run, expect failure.
- [ ] Implement page + redirect + footer link. Run `pnpm --filter @uc/web test && pnpm --filter @uc/web build`.
- [ ] Browser check: both themes, 390px, source link opens NHS page.
- [ ] Commit: `feat: add standalone /urgent when-to-get-help page`

### Task 2: Tracker store and types

**Files:** Create `apps/web/lib/tracker/types.ts`, `apps/web/lib/tracker/store.ts`; test `apps/web/test/tracker-store.test.ts` (new vitest environment `jsdom` if missing — add `jsdom` only as devDependency, or use the `happy-dom` already present if so).

**Produces:**

```ts
// types.ts — one entry per day, patient-entered
export interface Entry {
  date: string;            // YYYY-MM-DD, the only identity — no names, ever
  stools: number;         // 0..20
  bristol: number;        // 1..7
  blood: 0 | 1 | 2;       // none | trace | lots
  pain: 0 | 1 | 2 | 3;    // none..severe
  urgency: 0 | 1 | 2 | 3;
  energy: 0 | 1 | 2 | 3;  // 3 = best
  medsTaken: boolean;
  note: string;           // max 500 chars, client-enforced
}
```

```ts
// store.ts — same shape as Feedback.tsx, versioned for migrations
const KEY = "uc-tracker";
const VERSION = 1;
export interface StorageLike { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
export function loadEntries(storage: StorageLike): Entry[];   // corrupt/foreign JSON → []
export function saveEntries(storage: StorageLike, entries: Entry[]): void; // try/catch, silently ignore quota
export const browserStorage: StorageLike | null;               // null when window/localStorage missing
```

- [ ] Tests: round-trip save/load; corrupt JSON → `[]`; foreign-shape JSON → `[]`; one entry per date (saving same date replaces); `saveEntries` swallows quota errors (pass a throwing fake). Run, expect failure, implement, pass.
- [ ] Commit: `feat(tracker): versioned local store for daily entries`

### Task 3: Tracker derivation (pure functions)

**Files:** Create `apps/web/lib/tracker/derive.ts`; test `apps/web/test/tracker-derive.test.ts`.

**Produces:** `summarise(entries, days=30): { avgStools: number; worstBlood: 0|1|2; avgPain: number; trend: "better"|"worse"|"flat"|"none" }`, `selfCheck(entries): { score: number | null; label: string }` (a partial-Mayo-style count — stools subscore + bleeding subscore only, **clearly labelled** "a self-check modelled on the partial Mayo score, not a diagnosis", with the source linked), and `redFlags(entries): string[]` — returns NHS wording from `URGENT` when a patient's own entries match it (e.g. ≥6 stools/day AND `blood === 2` for 2 consecutive days → surface the "a lot of blood" item). All thresholds must quote `URGENT`/NHS phrasing, never invented clinical rules.

- [ ] Tests: seeded 30-day fixtures → exact `summarise` numbers; trend up/down/flat/empty; `redFlags` fires only on the defined patterns; `selfCheck` null-safe on empty. Run, expect failure, implement, pass.
- [ ] Commit: `feat(tracker): pure derive helpers with self-check and red-flag logic`

### Task 4: Tracker UI

**Files:** Create `apps/web/app/tools/tracker/page.tsx`, `apps/web/components/tracker/EntryForm.tsx`, `HistoryChart.tsx` (inline SVG line + blood markers, no chart dependency), `TrendSummary.tsx`; modify `apps/web/components/Header.tsx` (add "Tools" link → `/tools/tracker`).

- [ ] EntryForm: today's entry prefilled from existing entry; sliders/segmented controls match the simulator's control style; `note` clamps at 500.
- [ ] `redFlags` result renders inside the page using `UrgentCare`-style presentation with a link to `/urgent`, and the tracker page shows the standing caveat ("Kept on this device only. Nothing is sent anywhere.") with a "Clear all my data" button calling `removeItem`.
- [ ] Browser check: enter 3 days offline (airplane mode), reload, data survives (service worker + localStorage); keyboard-only entry; both themes.
- [ ] Commit: `feat(tracker): daily check-in page with trend chart and red-flag surfacing`

### Task 5: Appointment sheet

**Files:** Create `apps/web/lib/appointment/{store.ts,types.ts}` (same pattern: `uc-meds`, `uc-questions` keys; `Med { name: string; dose: string }`, `Question { text: string; askedAt?: string }`), `apps/web/app/tools/appointment/page.tsx`, `apps/web/components/tracker/AppointmentSheet.tsx`; modify `apps/web/app/print.css`.

- [ ] Tests: med/question store round-trip + corrupt JSON → `[]`, same fake-throwing-storage case. Implement.
- [ ] Sheet: 30-day `summarise` block, med table, question checklist (patient-entered; optional "suggested questions" seeded from medicine-topic science lines, each linking to its topic anchor), printed date. JSON export/import round-trip (Blob download, `FileReader` import) with a vitest test on the pure `serialize`/`deserialize` functions.
- [ ] Print check: one page, no nav/footer (extends existing print rules), `details` forced open.
- [ ] Commit: `feat(appointment): printable sheet and JSON round-trip`

### Task 6: Treatment deep-dive pages

**Files:** Create `packages/evidence/src/drugs.ts`, test `packages/evidence/test/drugs.test.ts`; create `apps/web/app/treatments/[id]/page.tsx`; modify `packages/evidence/src/index.ts`, `apps/web/components/Topic.tsx` (each medicine topic gains a "Full guide" link), `packages/evidence/src/sources.ts` (add ACG/AGA guideline + BSG PMIDs as sources).

**Produces:**

```ts
export interface DrugFact { fact: string; sourceId: string }
export interface Drug {
  id: string;                 // matches a medicine topic id or an agent id
  title: string;
  class: "aminosalicylate" | "corticosteroid" | "biologic-anticytokine" | "antitrafficking" | "jak" | "sip";
  onset: DrugFact;            // realistic time-to-effect, sourced
  monitoring: DrugFact[];      // labs/screens before and during
  tapering?: DrugFact;        // corticosteroid only
  vaccines?: DrugFact;        // screening before starting biologics
}
export const DRUGS: Drug[];
export function drugHref(d: Drug): string;  // `/treatments/${d.id}`
```

Content seed: the 4 classes behind existing medicine topics (5‑ASA incl. mesalamine rectal; prednisone/budesonide with tapering; anti‑TNF/anti‑IL‑23/UST biologics; vedolizumab; then upadacitinib and ozanimod from the approved‑agents list), each fact carrying a real PMID/URL.

- [ ] Tests: every fact's `sourceId` exists in `SOURCES`; every `Drug.id` is unique and either a medicine topic id or referenced by one; no empty `DrugFact.fact`. Run, expect failure, implement, pass.
- [ ] Page: static params from `DRUGS`, `notFound()` otherwise; facts render with red source links; caveats visible; `pnpm verify:evidence` green.
- [ ] Commit: `feat(treatments): sourced deep-dive pages per drug class`

### Task 7: Eating guide

**Files:** Create `packages/evidence/src/eating.ts`, test `packages/evidence/test/eating.test.ts`; create `apps/web/app/eating/page.tsx`; modify `packages/evidence/src/index.ts`, `apps/web/components/Header.tsx`.

**Produces:** `EATING: { id: string; title: string; plain: string; caveat: string; science: string[]; sourceIds: string[] }[]` — sections: "During a flare", "In remission", "What the evidence supports" (cross-links `curcumin`, `probiotics`, `fmt`, `diet` topics), "Common myths, checked". Constraint: no diet cures anything — the strongest claim allowed is "may help symptoms", each sourced (NIDDK, BSG, existing topic sources).

- [ ] Tests: every section sourced, non-empty, `sourceIds ⊆ SOURCES`; plain-sentence rule (≤22 words/sentence, same helper as topics test). Implement, pass.
- [ ] Page + nav link. Browser check. Commit: `feat(eating): sourced eating guide, flare vs remission`

### Task 8: Docs and full pass

**Files:** Modify `README.md` (Layout table gains the tools), `CONTRIBUTING.md`.

- [ ] `pnpm install && pnpm test && pnpm typecheck && pnpm build && pnpm verify:evidence && pnpm verify:links`.
- [ ] Browser sweep: every route at 390/1440, both themes, keyboard-only, no console errors, PWA still installs offline.
- [ ] Commit: `docs: stage 2 tools`