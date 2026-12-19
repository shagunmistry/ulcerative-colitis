// Pure helpers for the research hub pages. No React, no I/O — fully testable.
import { PHASES, type ClinicalTrial } from "@uc/evidence";

export interface PhaseCount {
  phase: ClinicalTrial["phase"];
  count: number;
}

/**
 * Counts per phase in fixed order (1 | 2 | 3 | 4 | combined | n/a).
 * Accepts any trial list (e.g. an empty active set) without crashing.
 */
export function phaseCounts(trials: readonly ClinicalTrial[]): PhaseCount[] {
  return PHASES.map((phase) => ({
    phase,
    count: trials.filter((t) => t.phase === phase).length,
  }));
}

/** English plural for count labels: "1 trial", "3 trials". */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
