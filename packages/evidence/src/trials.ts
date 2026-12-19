// Typed accessors over the committed ClinicalTrials.gov snapshot
// (packages/evidence/data/trials.json, produced by pipelines/fetch-trials.mjs).
import raw from "../data/trials.json";

export interface Trial {
  nctId: string;
  title: string;
  phase: "1" | "2" | "3" | "4" | "combined" | "n/a";
  status: string;
  sponsor: string;
  startedOn?: string;
  completesOn?: string;
  enrollment?: number;
}

export interface Snapshot {
  fetchedOn: string;
  trials: Trial[];
}

// Recruitment statuses counted as "active" (ongoing or about to start).
// Completed/terminated/withdrawn/suspended/unknown trials are excluded.
export const ACTIVE_STATUSES: string[] = [
  "RECRUITING",
  "ACTIVE_NOT_RECRUITING",
  "ENROLLING_BY_INVITATION",
  "NOT_YET_RECRUITING",
];

export const PHASES: Trial["phase"][] = ["1", "2", "3", "4", "combined", "n/a"];

const snapshot = raw as Snapshot;

/** The raw committed snapshot (as parsed). */
export { snapshot };

/** The raw committed snapshot (all trials, unfiltered). */
export function allTrials(): Trial[] {
  return snapshot.trials;
}

/** Trials whose status is in ACTIVE_STATUSES. */
export function activeTrials(): Trial[] {
  return activeTrialsIn(snapshot);
}

/** Injectable variant of activeTrials for fixtures/tests. */
export function activeTrialsIn(s: Snapshot): Trial[] {
  return s.trials.filter((t) => ACTIVE_STATUSES.includes(t.status));
}

/** Every active trial bucketed by phase — buckets are exhaustive and disjoint. */
export function byPhase(): Record<Trial["phase"], Trial[]> {
  return byPhaseIn(activeTrials());
}

/** Injectable variant of byPhase for fixtures/tests (empty buckets included). */
export function byPhaseIn(trials: Trial[]): Record<Trial["phase"], Trial[]> {
  const buckets = { "1": [], "2": [], "3": [], "4": [], combined: [], "n/a": [] } as Record<Trial["phase"], Trial[]>;
  for (const t of trials) buckets[t.phase].push(t);
  return buckets;
}

/** The date the snapshot was fetched (YYYY-MM-DD). */
export function snapshotDate(): string {
  return snapshot.fetchedOn;
}

/** Alias so consumers can import the snapshot type as `ClinicalTrial` directly. */
export type { Trial as ClinicalTrial };
