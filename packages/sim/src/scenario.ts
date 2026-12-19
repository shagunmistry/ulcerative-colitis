/**
 * Compact, URL-safe codec for shareable scenario URLs.
 *
 * Format (version 1), all tokens concatenated with no separators:
 *   "1"                       version marker
 *   "d" <days>                whole days, e.g. d365
 *   "u" <susceptibility>      susceptibility in per-mille, zero-padded to 4 digits (0..1000)
 *   "g" <day> "." <size>      one per trigger; size in per-mille (0..1000), e.g. g20.0700
 *   "x" <code> <startDay> "." <strength> [ "-" <stopDay> ]
 *                            one per treatment; code is a single letter:
 *                            a=aminosalicylate s=corticosteroid c=cytokine t=trafficking m=microbial
 *                            strength in per-mille, e.g. xc150.0850 or xs40.0500-70
 *
 * Deterministic: fields are emitted in a fixed order, numbers are rounded to
 * integers (days) or per-mille (0..1 values, i.e. three decimal places).
 * Lossless within that quantisation, which covers every value the UI can
 * produce. The alphabet is [0-9a-z.-] so the encoding is already
 * encodeURIComponent-safe — no & or # can ever appear unencoded.
 *
 * decodeScenario is total: it returns null for empty, garbage, truncated,
 * out-of-range or trailing-junk input and never throws.
 */
import type { Scenario, TherapyId } from "./index";

const THERAPY_CODES: Record<TherapyId, string> = {
  aminosalicylate: "a",
  corticosteroid: "s",
  cytokine: "c",
  trafficking: "t",
  microbial: "m",
};

const CODE_TO_THERAPY = new Map<string, TherapyId>(
  Object.entries(THERAPY_CODES).map(([id, code]) => [code, id as TherapyId]),
);

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const int = (x: number) => Math.round(x).toString();
/** 0..1 value as zero-padded per-mille, e.g. 0.7 -> "0700", 1 -> "1000". */
const perm = (v: number) => String(Math.round(clamp01(v) * 1000)).padStart(4, "0");

export function encodeScenario(s: Scenario): string {
  let out = `1d${int(s.days)}u${perm(s.susceptibility)}`;
  for (const t of s.triggers) out += `g${int(t.day)}.${perm(t.size)}`;
  for (const t of s.treatments) {
    out += `x${THERAPY_CODES[t.id]}${int(t.startDay)}.${perm(t.strength)}`;
    if (t.stopDay !== undefined) out += `-${int(t.stopDay)}`;
  }
  return out;
}

export function decodeScenario(input: string): Scenario | null {
  if (typeof input !== "string" || input[0] !== "1") return null;
  let i = 1;
  const expect = (c: string): boolean => {
    if (input[i] !== c) return false;
    i++;
    return true;
  };
  const digits = (max = 6): number | null => {
    const start = i;
    while (i < input.length && i - start < max && input[i]! >= "0" && input[i]! <= "9") i++;
    if (i === start) return null;
    return Number(input.slice(start, i));
  };
  const permille = (): number | null => {
    const v = digits(4);
    return v === null || v > 1000 ? null : v;
  };

  if (!expect("d")) return null;
  const days = digits();
  if (days === null || days < 0) return null;

  if (!expect("u")) return null;
  const susceptibility = permille();
  if (susceptibility === null) return null;

  const triggers: { day: number; size: number }[] = [];
  while (input[i] === "g") {
    i++;
    const day = digits();
    if (day === null || day < 0 || !expect(".")) return null;
    const size = permille();
    if (size === null) return null;
    triggers.push({ day, size: size / 1000 });
  }

  const treatments: { id: TherapyId; strength: number; startDay: number; stopDay?: number }[] = [];
  while (input[i] === "x") {
    i++;
    const id = CODE_TO_THERAPY.get(input[i]!);
    if (!id) return null;
    i++;
    const startDay = digits();
    if (startDay === null || startDay < 0 || !expect(".")) return null;
    const strength = permille();
    if (strength === null) return null;
    const treatment: { id: TherapyId; strength: number; startDay: number; stopDay?: number } = {
      id,
      strength: strength / 1000,
      startDay,
    };
    if (input[i] === "-") {
      i++;
      const stopDay = digits();
      if (stopDay === null || stopDay < startDay) return null;
      treatment.stopDay = stopDay;
    }
    treatments.push(treatment);
  }

  if (i !== input.length) return null;

  return { days, susceptibility: susceptibility / 1000, triggers, treatments };
}
