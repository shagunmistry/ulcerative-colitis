// Horizontal inline-SVG bar chart of active trial counts per phase.
// Server component: no client JS, no interactivity.
import { phaseCounts, type PhaseCount } from "@/lib/research";
import type { ClinicalTrial } from "@uc/evidence";

const LABELS: Record<ClinicalTrial["phase"], string> = {
  "1": "Phase 1",
  "2": "Phase 2",
  "3": "Phase 3",
  "4": "Phase 4",
  combined: "Combined phases",
  "n/a": "Not phase-assigned",
};

const BAR = 26; // row height
const LABEL_W = 128; // svg-side label column width
const TRACK_W = 320;

export function PhaseChart({ trials }: { trials: ClinicalTrial[] }) {
  const counts: PhaseCount[] = phaseCounts(trials);
  const max = Math.max(1, ...counts.map((c) => c.count));
  const width = LABEL_W + TRACK_W;
  const height = counts.length * BAR;

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="img"
        aria-label={`Active trials by phase: ${counts
          .map((c) => `${LABELS[c.phase]} ${c.count}`)
          .join(", ")}.`}
      >
        {counts.map((c, i) => {
          const w = (c.count / max) * TRACK_W;
          return (
            <g key={c.phase} transform={`translate(0 ${i * BAR})`}>
              <text x="0" y={18} className="fill-[var(--ink-soft)]" fontSize="13">
                {LABELS[c.phase]}
              </text>
              <rect x={LABEL_W} y={6} width={TRACK_W} height={14} className="fill-[var(--surface-2)]" />
              <rect x={LABEL_W} y={6} width={w} height={14} className="fill-[var(--ink)]" />
              <text x={LABEL_W + Math.max(w, 0) + 8} y={18} fontSize="13" className="fill-[var(--ink)]">
                {c.count}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">Number of active ulcerative colitis trials in each phase.</figcaption>
      <table className="mt-4 text-sm">
        <caption className="sr-only">Active trials by phase</caption>
        <tbody>
          {counts.map((c) => (
            <tr key={c.phase}>
              <th scope="row" className="pr-6 text-left font-normal text-[var(--ink-soft)]">
                {LABELS[c.phase]}
              </th>
              <td className="timecode">{c.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
