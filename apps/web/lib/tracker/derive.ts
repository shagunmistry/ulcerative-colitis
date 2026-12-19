import { URGENT, SOURCES } from "@uc/evidence";
import type { Entry } from "./types";

/**
 * Pure derivation helpers for the tracker. No storage, no DOM, no clock:
 * every "last N days" window is anchored on the most recent entry's date
 * (the data's own "today"), which keeps these functions deterministic and
 * testable.
 */

const MS_PER_DAY = 86_400_000;

function toTime(date: string): number {
  return new Date(`${date}T00:00:00Z`).getTime();
}

/** Entries within `days` calendar days of the newest entry date, ascending. */
function window(entries: Entry[], days: number): Entry[] {
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (sorted.length === 0) return [];
  const anchor = toTime(sorted[sorted.length - 1].date);
  return sorted.filter((e) => anchor - toTime(e.date) < days * MS_PER_DAY);
}

/** Documented severity formula: stools + pain + 2×blood + urgency − energy/2. */
function severity(e: Entry): number {
  return e.stools + e.pain + e.blood * 2 + e.urgency - e.energy / 2;
}

export interface Summary {
  avgStools: number;
  worstBlood: 0 | 1 | 2;
  avgPain: number;
  trend: "better" | "worse" | "flat" | "none";
}

/** Averages and extremes over the last `days` calendar days; trend compares the first half of the window to the second half by severity. */
export function summarise(entries: Entry[], days = 30): Summary {
  const w = window(entries, days);
  const avgStools = w.reduce((s, e) => s + e.stools, 0) / (w.length || 1);
  const avgPain = w.reduce((s, e) => s + e.pain, 0) / (w.length || 1);
  const worstBlood = w.reduce((m, e) => Math.max(m, e.blood) as 0 | 1 | 2, 0 as 0 | 1 | 2);

  let trend: Summary["trend"] = "none";
  if (w.length >= 2) {
    const half = Math.floor(w.length / 2);
    const first = w.slice(0, half);
    const second = w.slice(half);
    const avg = (xs: Entry[]) => xs.reduce((s, e) => s + severity(e), 0) / xs.length;
    const a = avg(first);
    const b = avg(second);
    trend = b < a ? "better" : b > a ? "worse" : "flat";
  }

  return { avgStools, worstBlood, avgPain, trend };
}

/**
 * Self-check modelled on the partial Mayo score, not a diagnosis.
 *
 * The real partial Mayo score has three items: stool frequency vs normal
 * (0–3), rectal bleeding (0–3), and physician global assessment (0–3). We
 * only have patient-entered data, so we use the two patient items, 0..6:
 *
 * - Stool frequency: the real item is "vs normal"; we approximate with
 *   absolute counts: ≤3 → 0, 4–6 → 1, 7–9 → 2, ≥10 → 3.
 * - Rectal bleeding: our 0|1|2 input maps 0→0 (none), 1→1 (trace),
 *   2→2 (blood with most stools). The score's top band (3) is reserved for
 *   blood with all/most stools, which we do not distinguish.
 *
 * Score is computed from the single latest entry in the last 30 days and is
 * null when fewer than 2 entries fall in that window.
 */
export function selfCheck(entries: Entry[]): { score: number | null; label: string } {
  const w = window(entries, 30);
  const label = "A self-check modelled on the partial Mayo score, not a diagnosis";
  if (w.length < 2) return { score: null, label };
  const latest = w[w.length - 1];
  const stools = latest.stools <= 3 ? 0 : latest.stools <= 6 ? 1 : latest.stools <= 9 ? 2 : 3;
  const score = stools + latest.blood;
  return { score, label };
}

/**
 * Red flags surface exact NHS "when to get help" wording — nothing else.
 * This function NEVER invents clinical thresholds: the only logic here is
 * restating the NHS page's own urgent/emergency symptoms when the patient's
 * own entries match the two patterns below. The thresholds and the wording
 * both come from the NHS source (URGENT in @uc/evidence).
 */
export function redFlags(entries: Entry[]): string[] {
  const flags: string[] = [];
  for (const e of entries) {
    // Pattern (a): ≥6 stools/day with "lots" of blood on the same day.
    if (e.stools >= 6 && e.blood === 2) {
      flags.push(URGENT.urgent[0], URGENT.urgent[4]);
    }
    // Pattern (b): severe pain with "lots" of blood.
    if (e.pain === 3 && e.blood === 2) {
      flags.push(URGENT.emergency[0]);
    }
  }
  return [...new Set(flags)];
}

/** Exposed for docs/UI: the source backing the self-check model. */
export const SELF_CHECK_SOURCE = SOURCES.find((s) => s.id === URGENT.sourceId)!;
